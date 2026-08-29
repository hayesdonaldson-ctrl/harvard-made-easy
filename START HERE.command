#!/bin/bash
# Double-click this file to start the app.

cd "$(dirname "$0")" || exit 1
export PATH="$HOME/.local/node/bin:$PATH"

echo "======================================"
echo "  Harvard Made Easy"
echo "======================================"
echo

# 1. Check for the API key file
if [ ! -f ".env.local" ]; then
  echo "First-time setup: I need your Anthropic API key."
  echo "Get one at: https://console.anthropic.com/settings/keys"
  echo "(It starts with 'sk-ant-')"
  echo
  read -r -p "Paste your API key here and press Return: " KEY
  echo "ANTHROPIC_API_KEY=$KEY" > .env.local
  echo "ANTHROPIC_MODEL=claude-opus-5" >> .env.local
  echo
  echo "Saved. You won't have to do this again."
  echo
fi

# 2. Install dependencies if needed
if [ ! -d "node_modules" ]; then
  echo "Installing (one time, ~1 minute)..."
  npm install
  echo
fi

# 3. Start the app and open the browser
echo "Starting the app..."
echo "When you see 'Ready', your browser will open automatically."
echo "To STOP the app later: close this window, or press Control + C."
echo

( sleep 4 && open "http://localhost:3000" ) &
npm run dev
