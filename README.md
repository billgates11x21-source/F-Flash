# Flashloan Arbitrage System

A complete, mainnet-ready flashloan arbitrage system for executing profitable trades across multiple DEXes using Balancer flashloans.

## Project Structure

```
flashloan-arbitrage-simple/
├── contracts/            # Smart contracts
│   ├── ArbitrageExecutor.sol
│   └── interfaces/
├── bot/                  # Off-chain arbitrage bot
│   ├── index.js
│   ├── arb-utils.js
│   └── config.js
├── dashboard/            # Frontend dashboard
│   ├── pages/
│   ├── components/
│   └── package.json
└── .env                  # Environment variables
```

## Quick Start

### Prerequisites

- Node.js v16+ and npm
- Ethereum wallet with ETH for deployment and gas
- RPC provider URL (Infura, Alchemy, etc.)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/flashloan-arbitrage-simple.git
cd flashloan-arbitrage-simple
```

2. Configure environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

### Smart Contract Deployment

To deploy the smart contract, you can use Remix IDE (https://remix.ethereum.org/):

1. Upload the contract files to Remix
2. Compile the contracts
3. Deploy ArbitrageExecutor.sol to Ethereum mainnet
4. Update the contract address in your `.env` file

### Running the Arbitrage Bot

1. Install bot dependencies:
```bash
cd bot
npm install
```

2. Start the bot:
```bash
node index.js
```

### Running the Dashboard

1. Install dashboard dependencies:
```bash
cd dashboard
npm install
```

2. Update the contract address in `.env.local`:
```
NEXT_PUBLIC_CONTRACT_ADDRESS=your_deployed_contract_address
```

3. Run the development server:
```bash
npm run dev
```

4. Deploy to production:
```bash
npm run build
npm run start
```

## Smart Contract Architecture

The `ArbitrageExecutor` contract is the core of the system, responsible for:

1. Receiving flashloans from Balancer V2
2. Executing arbitrage swaps across multiple DEXes
3. Repaying the flashloan with profit
4. Managing funds securely

## Off-chain Bot

The bot continuously monitors for arbitrage opportunities by:

1. Checking price differences across DEXes
2. Simulating potential arbitrage trades
3. Calculating expected profit after gas costs
4. Executing profitable trades through the smart contract

## Dashboard

The dashboard provides a user interface for:

1. Monitoring contract status and balance
2. Viewing arbitrage history and profits
3. Withdrawing funds from the contract
4. Analyzing performance metrics

## Security Considerations

- **Private Key Management**: Never commit private keys to version control
- **Access Control**: Only the owner can execute arbitrage and withdraw funds
- **Gas Optimization**: Efficient execution to maximize profit
- **Slippage Protection**: Minimum output amounts to prevent sandwich attacks

## License

MIT