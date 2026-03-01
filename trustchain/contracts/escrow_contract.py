"""
TrustChain Escrow Smart Contract — PyTeal
==========================================
A stateful application implementing a 5-state escrow machine for
secure peer-to-peer marketplace transactions on Algorand.

States:
    0 = Created    — order initialized with seller, price
    1 = Funded     — buyer locked funds via atomic group txn
    2 = Delivered  — seller marked item as delivered
    3 = Completed  — buyer confirmed delivery, funds released
    4 = Refunded   — dispute/timeout, funds returned to buyer

Global State Keys:
    seller   (bytes)  — seller's Algorand address
    buyer    (bytes)  — buyer's Algorand address
    price    (int)    — price in microAlgos
    status   (int)    — current escrow state
    created_at (int)  — round when escrow was created
"""

from pyteal import (
    Approve,
    Btoi,
    Reject,
    App,
    Assert,
    Bytes,
    Cond,
    Global,
    Gtxn,
    If,
    InnerTxnBuilder,
    Int,
    Mode,
    OnComplete,
    Return,
    Seq,
    TxnField,
    TxnType,
    Txn,
    compileTeal,
)

# --------------- Constants ---------------
STATUS_CREATED = Int(0)
STATUS_FUNDED = Int(1)
STATUS_DELIVERED = Int(2)
STATUS_COMPLETED = Int(3)
STATUS_REFUNDED = Int(4)

# Timeout: ~1000 rounds ≈ ~1 hour on Algorand
TIMEOUT_ROUNDS = Int(1000)

# Global state keys
KEY_SELLER = Bytes("seller")
KEY_BUYER = Bytes("buyer")
KEY_PRICE = Bytes("price")
KEY_STATUS = Bytes("status")
KEY_CREATED_AT = Bytes("created_at")


def approval_program():
    """Main approval program for the escrow contract."""

    # ============ Application Creation ============
    # Args: seller_address (bytes), price_microalgos (int)
    on_create = Seq(
        Assert(Txn.application_args.length() == Int(2)),
        App.globalPut(KEY_SELLER, Txn.application_args[0]),
        App.globalPut(KEY_PRICE, Btoi(Txn.application_args[1])),
        App.globalPut(KEY_BUYER, Bytes("")),
        App.globalPut(KEY_STATUS, STATUS_CREATED),
        App.globalPut(KEY_CREATED_AT, Global.round()),
        Approve(),
    )

    # ============ Fund Escrow ============
    # Buyer sends an atomic group: [PaymentTxn, AppCallTxn]
    # PaymentTxn pays `price` to the escrow app address
    # AppCallTxn updates state to FUNDED
    on_fund = Seq(
        # Must be in Created state
        Assert(App.globalGet(KEY_STATUS) == STATUS_CREATED),
        # Must be a group of exactly 2 transactions
        Assert(Global.group_size() == Int(2)),
        # First txn in group must be a payment
        Assert(Gtxn[0].type_enum() == TxnType.Payment),
        # Payment must be to this app's address
        Assert(Gtxn[0].receiver() == Global.current_application_address()),
        # Payment amount must match the price
        Assert(Gtxn[0].amount() == App.globalGet(KEY_PRICE)),
        # This app call must be the second txn
        Assert(Txn.group_index() == Int(1)),
        # Sender cannot be the seller
        Assert(Txn.sender() != App.globalGet(KEY_SELLER)),
        # Store buyer and update status
        App.globalPut(KEY_BUYER, Txn.sender()),
        App.globalPut(KEY_STATUS, STATUS_FUNDED),
        Approve(),
    )

    # ============ Mark as Delivered ============
    # Only the seller can mark the item as delivered
    on_deliver = Seq(
        Assert(App.globalGet(KEY_STATUS) == STATUS_FUNDED),
        Assert(Txn.sender() == App.globalGet(KEY_SELLER)),
        App.globalPut(KEY_STATUS, STATUS_DELIVERED),
        Approve(),
    )

    # ============ Confirm Delivery & Release Funds ============
    # Buyer confirms receipt → funds released to seller via inner txn
    on_confirm = Seq(
        Assert(App.globalGet(KEY_STATUS) == STATUS_DELIVERED),
        Assert(Txn.sender() == App.globalGet(KEY_BUYER)),
        # Release funds to seller via inner transaction
        InnerTxnBuilder.Begin(),
        InnerTxnBuilder.SetFields(
            {
                TxnField.type_enum: TxnType.Payment,
                TxnField.receiver: App.globalGet(KEY_SELLER),
                TxnField.amount: App.globalGet(KEY_PRICE),
                TxnField.fee: Int(0),  # fee paid by outer txn
            }
        ),
        InnerTxnBuilder.Submit(),
        App.globalPut(KEY_STATUS, STATUS_COMPLETED),
        Approve(),
    )

    # ============ Refund ============
    # Refund buyer if timeout elapsed (seller can also trigger)
    # Allowed from FUNDED or DELIVERED states
    on_refund = Seq(
        Assert(
            (App.globalGet(KEY_STATUS) == STATUS_FUNDED)
            | (App.globalGet(KEY_STATUS) == STATUS_DELIVERED)
        ),
        # Either buyer requests refund, or seller triggers,
        # or timeout has passed
        Assert(
            (Txn.sender() == App.globalGet(KEY_BUYER))
            | (Txn.sender() == App.globalGet(KEY_SELLER))
            | (
                Global.round()
                > App.globalGet(KEY_CREATED_AT) + TIMEOUT_ROUNDS
            )
        ),
        # Refund buyer via inner transaction
        InnerTxnBuilder.Begin(),
        InnerTxnBuilder.SetFields(
            {
                TxnField.type_enum: TxnType.Payment,
                TxnField.receiver: App.globalGet(KEY_BUYER),
                TxnField.amount: App.globalGet(KEY_PRICE),
                TxnField.fee: Int(0),
            }
        ),
        InnerTxnBuilder.Submit(),
        App.globalPut(KEY_STATUS, STATUS_REFUNDED),
        Approve(),
    )

    # ============ Router ============
    # Route based on application_args[0]
    on_call = Cond(
        [Txn.application_args[0] == Bytes("fund"), on_fund],
        [Txn.application_args[0] == Bytes("deliver"), on_deliver],
        [Txn.application_args[0] == Bytes("confirm"), on_confirm],
        [Txn.application_args[0] == Bytes("refund"), on_refund],
    )

    # ============ Main Program ============
    program = Cond(
        [Txn.application_id() == Int(0), on_create],
        [Txn.on_completion() == OnComplete.NoOp, on_call],
        [Txn.on_completion() == OnComplete.OptIn, Approve()],
        [Txn.on_completion() == OnComplete.CloseOut, Approve()],
        [Txn.on_completion() == OnComplete.DeleteApplication, Approve()],
        [Txn.on_completion() == OnComplete.UpdateApplication, Reject()],
    )

    return program


def clear_state_program():
    """Clear state program — always approves."""
    return Approve()


if __name__ == "__main__":
    # Compile approval program
    approval_teal = compileTeal(
        approval_program(), mode=Mode.Application, version=6
    )
    with open("escrow_approval.teal", "w") as f:
        f.write(approval_teal)
    print("✅ Compiled escrow_approval.teal")

    # Compile clear state program
    clear_teal = compileTeal(
        clear_state_program(), mode=Mode.Application, version=6
    )
    with open("escrow_clear.teal", "w") as f:
        f.write(clear_teal)
    print("✅ Compiled escrow_clear.teal")
