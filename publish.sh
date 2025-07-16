#!/usr/bin/env bash
set -e

export PATH="$HOME/.local/bin:$PATH"
echo "Publishing to IPFS..."
CID=$(~/.local/bin/ipfs add -r . --cid-version=1 --quieter | tail -1)
echo "Published with CID: $CID"
echo "IPFS URI: ipfs://$CID"
