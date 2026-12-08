#!/bin/bash
# Double-click to send your changes to GitHub. Vercel then updates the live link.
LIVE="https://hackathon-ibc2026-projectx.vercel.app"

finish() {
  echo
  echo "$1"
  echo
  read -r -p "Press Return to close."
  exit "${2:-0}"
}

cd "$(dirname "$0")" || finish "Could not open the project folder." 1

[ "$(git branch --show-current)" = "main" ] || finish "Not on the main branch, so nothing was published. Ask for help." 1

git add -A

if ! git diff --cached --quiet; then
  echo "These files changed:"
  git diff --cached --name-status
  echo
  echo "The repository is public: anyone can see what you publish."
  read -r -p "Publish these changes? (y/n) " answer
  if [ "$answer" != "y" ]; then
    git reset -q
    finish "Cancelled. Nothing was published."
  fi
  git commit -q -m "Update app ($(date '+%d %b %H:%M'))" || finish "Could not save the changes. Ask for help." 1
fi

echo "Getting your teammates' changes..."
if ! git pull -q --rebase origin main; then
  git rebase --abort 2>/dev/null
  finish "Nothing was published: either there is no internet, or a teammate changed the same lines. Your files are safe. Ask for help." 1
fi

if [ "$(git rev-list --count origin/main..HEAD)" = "0" ]; then
  finish "Nothing new to publish."
fi

git push -q origin main || finish "Could not upload. Check your internet and GitHub sign-in." 1
finish "Published. The live link updates in about a minute:
$LIVE"
