Open a terminal inside your project folder and run:
# Initialize Git (if not already initialized)
git init

# Add all files
git add .

# Commit them
git commit -m "Initial commit - Americano app setup"

# Add your GitHub repo as remote
git remote add origin https://github.com/YOUR_USERNAME/padel-app.git

# Push to GitHub
git branch -M main
git push -u origin main
======================================
# On your desktop (other PC)
# When you want to start working there:

# Clone the repo
git clone https://github.com/YOUR_USERNAME/padel-app.git

# Go into the folder
cd padel-app

# Install dependencies
npm install   # or yarn install / pnpm install depending on your package manager
======================================
# Workflow going forward
# When you make changes on Laptop:

git add .
git commit -m "Describe the change"
git push

# When you move to Desktop:
git pull
=================
# Remove and re-add
git remote remove origin
git remote add origin https://github.com/sebastiantaru/padel-expo-tabs.git

