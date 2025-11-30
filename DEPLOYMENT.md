# Deploying Cityscape to GitHub Pages

This project is configured to automatically deploy to GitHub Pages whenever you push to the master branch.

## Initial Setup

### 1. Enable GitHub Pages

1. Go to your GitHub repository
2. Click **Settings** → **Pages** (in the left sidebar)
3. Under **Source**, select:
   - Source: **GitHub Actions**

### 2. Update Repository Name (if needed)

If your repository name is **not** `cityscape`, update the base path in `vite.config.js`:

```javascript
base: process.env.NODE_ENV === 'production' ? '/YOUR-REPO-NAME/' : '/',
```

Replace `YOUR-REPO-NAME` with your actual repository name.

### 3. Push to GitHub

```bash
git add .
git commit -m "Setup GitHub Pages deployment"
git push origin master
```

The GitHub Action will automatically:
- Install dependencies
- Build the project
- Deploy to GitHub Pages

### 4. Access Your Game

After deployment completes (usually 1-2 minutes), your game will be available at:

```
https://YOUR-USERNAME.github.io/cityscape/
```

Replace `YOUR-USERNAME` with your GitHub username.

## Manual Deployment

You can also trigger deployment manually:

1. Go to **Actions** tab in your repository
2. Select **Deploy to GitHub Pages** workflow
3. Click **Run workflow**

## Local Testing

To test the production build locally:

```bash
npm run build
npm run preview
```

This will build and serve the production version at `http://localhost:4173`

## Troubleshooting

### Build Fails

- Check the Actions tab for error logs
- Make sure all dependencies are listed in `package.json`
- Verify Node version compatibility (requires Node 20+)

### Page Shows 404

- Verify GitHub Pages is enabled in repository settings
- Check that the base path in `vite.config.js` matches your repo name
- Wait a few minutes for GitHub Pages to update

### Assets Not Loading

- Ensure the base path is correctly set in `vite.config.js`
- Clear browser cache and hard reload (Ctrl+F5)

## Build Output

The build creates a `dist` folder with:
- Minified JavaScript
- Optimized assets
- Production-ready HTML

Do not commit the `dist` folder - it's automatically generated during deployment.
