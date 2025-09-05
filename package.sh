#!/bin/bash

# Create a zip file of the entire project
echo "Creating flashloan-arbitrage-simple.zip..."
zip -r flashloan-arbitrage-simple.zip . -x "node_modules/*" "*/node_modules/*" ".git/*"

echo "Package created: flashloan-arbitrage-simple.zip"
echo "Size: $(du -h flashloan-arbitrage-simple.zip | cut -f1)"