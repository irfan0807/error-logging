# Installation & Build Instructions

## Prerequisites

- Node.js 16+ and npm 8+
- TypeScript 5.0+ (included as dev dependency)

## Step 1: Install Dependencies

Open a terminal/PowerShell in the project directory and run:

```powershell
cd C:\workspace\error-logger
npm install
```

This will install:
- `typescript` - TypeScript compiler
- `rimraf` - Cross-platform file deletion
- `@types/node` - Node.js type definitions

## Step 2: Build the Package

Compile TypeScript to JavaScript:

```powershell
npm run build
```

This command:
1. Cleans the `dist/` folder
2. Compiles TypeScript files
3. Generates type definition files (`.d.ts`)
4. Creates source maps

### Build Output

After building, you'll have:
```
dist/
├── index.js         - Main entry point (CommonJS)
├── index.d.ts       - TypeScript definitions
├── index.d.ts.map   - Source map for types
├── index.js.map     - Source map for JavaScript
├── error-logger.js
├── error-logger.d.ts
├── transport.js
├── transport.d.ts
├── s3-transport.js
├── s3-transport.d.ts
├── types.js
├── types.d.ts
├── utils.js
└── utils.d.ts
```

## Step 3: Test Locally

### Option A: Browser Demo

1. Build the package first
2. Open `example.html` in your browser
3. Open browser DevTools (F12)
4. Click the test buttons to see errors being logged

### Option B: Link for Local Testing

Test the package in another project without publishing:

```powershell
# In the error-logger directory
npm link

# In your test project
npm link @tetrabillboard/error-logger
```

Then in your test project:

```javascript
import { initErrorLogger } from '@tetrabillboard/error-logger';

initErrorLogger({
  endpoint: 'http://localhost:3000/log-error',
  appName: 'test-app',
  environment: 'development',
  debug: true
});
```

### Option C: Install from Local Folder

In your test project:

```powershell
npm install C:\workspace\error-logger
```

## Step 4: Publish to NPM (Optional)

### First Time Setup

```powershell
# Create NPM account (if you don't have one)
# Visit: https://www.npmjs.com/signup

# Login to NPM
npm login
```

### Publish

```powershell
# Make sure you're in the package directory
cd C:\workspace\error-logger

# Verify package contents
npm pack --dry-run

# Publish (scoped package requires --access public)
npm publish --access public
```

### Update Version

Before publishing updates:

```powershell
# Patch version (1.0.0 -> 1.0.1)
npm version patch

# Minor version (1.0.0 -> 1.1.0)
npm version minor

# Major version (1.0.0 -> 2.0.0)
npm version major
```

## Troubleshooting

### Build Errors

If you encounter TypeScript errors:

```powershell
# Clean and rebuild
npm run clean
npm run build
```

### NPM Publish Errors

**Error: Package name already exists**
- The package name `@tetrabillboard/error-logger` might be taken
- Change the `name` in `package.json` to something unique

**Error: You must be logged in**
```powershell
npm login
```

**Error: You do not have permission to publish**
- Make sure you own the `@tetrabillboard` scope
- Or use a different scope/name

### Link Errors

If `npm link` doesn't work:

```powershell
# Unlink first
npm unlink @tetrabillboard/error-logger

# Then link again
npm link
```

## NPM Scripts

All available npm scripts:

```powershell
# Build everything
npm run build

# Build CommonJS
npm run build:cjs

# Build type definitions
npm run build:types

# Clean dist folder
npm run clean

# Run before publishing (automatic)
npm run prepublishOnly
```

## Development Workflow

Typical development workflow:

1. Make changes to source files in `src/`
2. Run `npm run build`
3. Test changes using `example.html` or `npm link`
4. Update `CHANGELOG.md`
5. Commit changes
6. Update version: `npm version patch|minor|major`
7. Publish: `npm publish --access public`

## Package Info

View package information:

```powershell
# Show all package details
npm pack --dry-run

# List files that will be published
npm pack

# View package.json
type package.json  # Windows
cat package.json   # Mac/Linux
```

## Clean Install

To reset everything:

```powershell
# Remove dependencies
Remove-Item -Recurse -Force node_modules

# Remove build output
npm run clean

# Reinstall
npm install

# Rebuild
npm run build
```

## Next Steps

After successful build:

1. ✅ Test the package thoroughly
2. ✅ Update README.md if needed
3. ✅ Add examples to examples/ folder
4. ✅ Write tests (optional but recommended)
5. ✅ Publish to NPM
6. ✅ Create GitHub repository
7. ✅ Add CI/CD pipeline (optional)

## Support

If you encounter issues:
1. Check the error message carefully
2. Verify Node.js and npm versions
3. Try clean install
4. Check TypeScript compiler version
5. Review `tsconfig.json` settings

---

**You're all set!** The package is ready to build and use.
