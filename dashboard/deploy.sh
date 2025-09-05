#!/bin/bash

# Build the Next.js application
echo "Building the dashboard application..."
npm run build

# Check if build was successful
if [ $? -ne 0 ]; then
  echo "Build failed. Exiting."
  exit 1
fi

# Deploy to production (example using Vercel)
echo "Deploying to production..."
npx vercel --prod

echo "Dashboard deployment complete!"