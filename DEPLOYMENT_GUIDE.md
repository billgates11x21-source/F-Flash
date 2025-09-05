# Flashloan Arbitrage System - Deployment Guide

This guide provides step-by-step instructions for deploying the complete flashloan arbitrage system to Ethereum mainnet.

## 1. Smart Contract Deployment

Since we're using a simplified approach without Hardhat, we'll deploy our contract using Remix IDE.

### 1.1 Prepare Contracts for Remix

1. Go to [Remix IDE](https://remix.ethereum.org/)
2. Create a new workspace
3. Create the following folder structure:
   - contracts/
     - interfaces/
   - Upload all contract files from your local `contracts` directory to the corresponding folders in Remix

### 1.2 Compile Contracts

1. Select the Solidity compiler tab
2. Choose compiler version 0.8.20
3. Enable optimization with 200 runs
4. Click "Compile ArbitrageExecutor.sol"

### 1.3 Deploy to Mainnet

1. Select the Deploy & Run Transactions tab
2. Set the environment to "Injected Provider - MetaMask" (or your preferred wallet)
3. Connect your wallet and ensure you're on Ethereum Mainnet
4. Select the ArbitrageExecutor contract
5. Click "Deploy"
6. Confirm the transaction in your wallet
7. Wait for the transaction to be mined

### 1.4 Verify Contract on Etherscan

1. Go to [Etherscan](https://etherscan.io/)
2. Search for your deployed contract address
3. Go to the "Contract" tab
4. Click "Verify and Publish"
5. Select "Solidity (Single file)" as the compiler type
6. Enter the compiler version (0.8.20)
7. Enable optimization with 200 runs
8. Copy and paste the flattened contract code
   - You can use Remix's "Flatten" feature to get the flattened code
9. Click "Verify and Publish"

### 1.5 Update Environment Variables

Update your `.env` file with the deployed contract address:

```
ARBITRAGE_EXECUTOR_ADDRESS=0xYourDeployedContractAddress
```

## 2. Bot Setup

### 2.1 Install Bot Dependencies

```bash
cd bot
npm install
```

### 2.2 Configure Bot

The bot will use the environment variables from the parent directory's `.env` file. Make sure the following values are set:

- `MAINNET_RPC_URL`: Your Ethereum RPC provider URL
- `PRIVATE_KEY`: Your wallet's private key
- `ARBITRAGE_EXECUTOR_ADDRESS`: The deployed contract address
- `MIN_PROFIT_THRESHOLD`: Minimum profit threshold in ETH
- `GAS_PRICE_MULTIPLIER`: Gas price multiplier for faster transactions
- `MAX_GAS_PRICE`: Maximum gas price in GWEI

### 2.3 Run the Bot

For production deployment, it's recommended to use a process manager like PM2:

```bash
# Install PM2 globally
npm install -g pm2

# Start the bot with PM2
pm2 start index.js --name arbitrage-bot

# Monitor the bot
pm2 logs arbitrage-bot

# Set up PM2 to start on system boot
pm2 startup
pm2 save
```

Alternatively, you can run the bot directly:

```bash
node index.js
```

## 3. Dashboard Deployment

### 3.1 Install Dashboard Dependencies

```bash
cd dashboard
npm install
```

### 3.2 Configure Dashboard

Create a `.env.local` file in the dashboard directory:

```bash
echo "NEXT_PUBLIC_CONTRACT_ADDRESS=0xYourDeployedContractAddress" > .env.local
```

### 3.3 Build and Deploy

For local testing:

```bash
# Run development server
npm run dev
```

For production deployment using Vercel:

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy to Vercel
vercel
```

Alternatively, you can deploy to any static hosting service:

```bash
# Build the application
npm run build

# The output will be in the .next directory
# Deploy this directory to your hosting service
```

## 4. System Verification

### 4.1 Verify Contract Functionality

1. Visit your contract on Etherscan
2. Check that the contract is verified and the code is readable
3. Verify that you are the owner of the contract

### 4.2 Verify Bot Operation

1. Check the bot logs to ensure it's running properly
2. Verify that it's correctly identifying arbitrage opportunities
3. Monitor for any errors or issues

### 4.3 Verify Dashboard

1. Open the deployed dashboard in your browser
2. Connect your wallet
3. Verify that the contract information is displayed correctly
4. Check that you can see the arbitrage history (if any)

## 5. Funding the Contract

If you want to execute arbitrages that require ETH (e.g., for gas optimization or certain swap types):

1. Send ETH to the contract address
2. The contract has a `receive()` function that allows it to accept ETH

## 6. Monitoring and Maintenance

### 6.1 Regular Monitoring

- Check the bot logs regularly for any issues
- Monitor the contract balance and profits
- Review gas costs and adjust parameters as needed

### 6.2 Updates and Maintenance

- Keep dependencies updated
- Monitor for any security vulnerabilities
- Adjust profit thresholds and gas parameters based on network conditions

### 6.3 Emergency Procedures

In case of issues:

1. Stop the bot: `pm2 stop arbitrage-bot`
2. Withdraw funds from the contract using the dashboard or directly through Etherscan
3. Fix the issue and redeploy if necessary

## 7. Security Best Practices

- **Private Key Security**: Store your private key securely, never in plain text or version control
- **Server Security**: Ensure your server has proper security measures (firewall, SSH key authentication, etc.)
- **Regular Audits**: Periodically review your setup for security vulnerabilities
- **Monitoring**: Set up alerts for unusual activity or large withdrawals