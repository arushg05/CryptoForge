"""
TrustChain — Escrow Contract Deployment Script
================================================
Deploys the compiled TEAL escrow contract to Algorand TestNet.

Usage:
    1. Create a .env file with DEPLOYER_MNEMONIC
    2. Run: py deploy.py

The script will:
    - Compile TEAL files via algod
    - Create the application on TestNet
    - Print the App ID for backend configuration
"""

import os
import sys
import base64
from dotenv import load_dotenv
from algosdk import account, mnemonic, encoding
from algosdk.v2client import algod
from algosdk.transaction import (
    ApplicationCreateTxn,
    OnComplete,
    StateSchema,
    PaymentTxn,
    wait_for_confirmation,
)
from algosdk.logic import get_application_address

load_dotenv()

# --------------- Configuration ---------------
ALGOD_ADDRESS = os.getenv("ALGOD_SERVER", "https://testnet-api.algonode.cloud")
ALGOD_TOKEN = os.getenv("ALGOD_TOKEN", "")
DEPLOYER_MNEMONIC = os.getenv("DEPLOYER_MNEMONIC", "")


def get_algod_client():
    """Create an algod client connected to TestNet."""
    return algod.AlgodClient(ALGOD_TOKEN, ALGOD_ADDRESS)


def compile_teal(client, teal_source):
    """Compile TEAL source code and return the compiled bytes."""
    response = client.compile(teal_source)
    return base64.b64decode(response["result"])


def deploy_escrow():
    """Deploy the escrow smart contract to Algorand TestNet."""

    # ── Validate mnemonic ──
    if not DEPLOYER_MNEMONIC:
        print("❌ Error: DEPLOYER_MNEMONIC not set in .env file")
        print("   Get a TestNet account and fund it at:")
        print("   https://bank.testnet.algorand.network/")
        return

    # ── Derive deployer account ──
    try:
        private_key = mnemonic.to_private_key(DEPLOYER_MNEMONIC)
    except Exception as e:
        print(f"❌ Invalid mnemonic: {e}")
        return

    deployer_address = account.address_from_private_key(private_key)
    print(f"📍 Deployer address: {deployer_address}")

    # ── Connect to algod ──
    client = get_algod_client()
    try:
        account_info = client.account_info(deployer_address)
    except Exception as e:
        print(f"❌ Cannot connect to algod: {e}")
        return

    balance = account_info.get("amount", 0)
    print(f"💰 Balance: {balance / 1_000_000:.4f} ALGO")

    if balance < 1_000_000:
        print("❌ Insufficient balance. Fund your account at:")
        print("   https://bank.testnet.algorand.network/")
        return

    # ── Read and compile TEAL ──
    for filename in ["escrow_approval.teal", "escrow_clear.teal"]:
        if not os.path.exists(filename):
            print(f"❌ Missing file: {filename}")
            print("   Run: py escrow_contract.py  to generate TEAL files")
            return

    with open("escrow_approval.teal", "r") as f:
        approval_source = f.read()
    with open("escrow_clear.teal", "r") as f:
        clear_source = f.read()

    try:
        approval_program = compile_teal(client, approval_source)
        clear_program = compile_teal(client, clear_source)
        print("✅ TEAL programs compiled successfully")
    except Exception as e:
        print(f"❌ TEAL compilation failed: {e}")
        return

    # ── State schema ──
    # Global: seller(bytes), buyer(bytes), price(int), status(int), created_at(int)
    global_schema = StateSchema(num_uints=3, num_byte_slices=2)
    local_schema = StateSchema(num_uints=0, num_byte_slices=0)

    # ── App args for on_create ──
    # The TEAL on_create expects 2 args:
    #   arg[0] = seller address (bytes, decoded from Algorand address)
    #   arg[1] = price in microAlgos (int, encoded as big-endian bytes)
    #
    # For this deploy test, we use the deployer as the seller
    # and a test price of 1 ALGO (1_000_000 microAlgos).
    test_seller = deployer_address
    test_price = 1_000_000  # 1 ALGO in microAlgos

    app_args = [
        encoding.decode_address(test_seller),   # arg[0]: seller address as raw bytes
        test_price.to_bytes(8, "big"),           # arg[1]: price as 8-byte big-endian
    ]

    # ── Get suggested params ──
    params = client.suggested_params()

    # ── Create application transaction ──
    txn = ApplicationCreateTxn(
        sender=deployer_address,
        sp=params,
        on_complete=OnComplete.NoOpOC,
        approval_program=approval_program,
        clear_program=clear_program,
        global_schema=global_schema,
        local_schema=local_schema,
        app_args=app_args,
    )

    # ── Sign and submit ──
    signed_txn = txn.sign(private_key)
    print("📤 Submitting create-app transaction...")

    try:
        tx_id = client.send_transaction(signed_txn)
    except Exception as e:
        print(f"❌ Transaction rejected: {e}")
        return

    print(f"   Tx ID: {tx_id}")

    # ── Wait for confirmation ──
    print("⏳ Waiting for confirmation...")
    try:
        result = wait_for_confirmation(client, tx_id, 10)
    except Exception as e:
        print(f"❌ Transaction failed: {e}")
        return

    app_id = result["application-index"]
    app_address = get_application_address(app_id)

    print()
    print("=" * 55)
    print("  ✅ Escrow Contract Deployed Successfully!")
    print("=" * 55)
    print(f"   App ID:       {app_id}")
    print(f"   App Address:  {app_address}")
    print(f"   Tx ID:        {tx_id}")
    print(f"   Explorer:     https://testnet.explorer.perawallet.app/application/{app_id}")
    print()
    print(f"   Test seller:  {test_seller}")
    print(f"   Test price:   {test_price / 1_000_000} ALGO")
    print()
    print(f"💡 Add APP_ID={app_id} to your backend .env file")

    # ── Fund the app account for inner transactions ──
    print()
    print("📤 Funding app account with 0.2 ALGO for inner txns...")

    # Refresh params (old ones might be stale)
    params = client.suggested_params()

    fund_txn = PaymentTxn(
        sender=deployer_address,
        sp=params,
        receiver=app_address,
        amt=200_000,  # 0.2 ALGO
    )
    signed_fund = fund_txn.sign(private_key)

    try:
        fund_tx_id = client.send_transaction(signed_fund)
        wait_for_confirmation(client, fund_tx_id, 10)
        print(f"✅ App account funded. Tx: {fund_tx_id}")
    except Exception as e:
        print(f"⚠️  Funding failed (non-critical): {e}")
        print("   You can fund it manually later.")

    print()
    print("🎉 Deployment complete!")


if __name__ == "__main__":
    deploy_escrow()
