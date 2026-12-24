/*global process */

// @ts-check
import { devices } from '@playwright/test';

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// require('dotenv').config();

const baseUrl = process.env.BASE_URL || 'https://localhost:4553/dotnet/';

/**
 * @see https://playwright.dev/docs/test-configuration
 * @type {import('@playwright/test').PlaywrightTestConfig}
 */
const config = {
	testDir: './e2e',
	/* Maximum time one test can run for. */
	timeout: 45 * 1000,
	expect: {
		/**
		 * Maximum time expect() should wait for the condition to be met.
		 * For example in `await expect(locator).toHaveText();`
		 */
		timeout: 5 * 1000
	},
	/* Run tests in files in parallel */
	fullyParallel: false,
	/* Fail the build on CI if you accidentally left test.only in the source code. */
	forbidOnly: !!process.env.CI,
	/* Retry on CI only */
	retries: process.env.CI ? 2 : 0,
	/* Opt out of parallel tests on CI. */
	workers: process.env.CI ? undefined : undefined,
	/* Reporter to use. See https://playwright.dev/docs/test-reporters */
	reporter: [['html', { outputFolder: 'e2e/playwright-report' }]],
	// globalSetup: './e2e/global-setup',
	/* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
	use: {
		/* Maximum time each action such as `click()` can take. Defaults to 0 (no limit). */
		actionTimeout: 10 * 1000,
		/* Base URL to use in actions like `await page.goto('/')`. */
		baseURL: baseUrl,

		/* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
		trace: 'on-first-retry',
		// Tell all tests to load signed-in state from 'storageState.json'.
		storageState: './e2e/storageStates/',
		// Set locale to US English, safe for number and date formats used in tests
		locale: 'en-US',

		/* Ignore SSL certificate errors in Playwright pages and contexts */
		ignoreHTTPSErrors: true
	},

	/* Configure projects for major browsers */
	projects: [
		{
			name: 'setup',
			testMatch: /global-setup\.js/
		},
		{
			name: 'inkball-sequential',
			testMatch: /InkBall\.spec\.js/,
			grepInvert: /AI tests/,
			dependencies: ['setup'],
			use: {
				...devices['Desktop Chrome'],
				/* Pass CLI flags directly to Chromium network stack to bypass SW SSL checks */
				launchOptions: { args: ['--ignore-certificate-errors', '--allow-insecure-localhost'] }
			}
		},
		{
			name: 'inkball-ai',
			testMatch: /InkBall\.spec\.js/,
			grep: /AI tests/,
			dependencies: ['inkball-sequential'],
			use: {
				...devices['Desktop Chrome'],
				/* Pass CLI flags directly to Chromium network stack to bypass SW SSL checks */
				launchOptions: { args: ['--ignore-certificate-errors', '--allow-insecure-localhost'] }
			}
		},
		{
			name: 'other',
			dependencies: ['setup'],
			testIgnore: /InkBall\.spec\.js/,
			use: {
				...devices['Desktop Chrome'],
				/* Pass CLI flags directly to Chromium network stack to bypass SW SSL checks */
				launchOptions: { args: ['--ignore-certificate-errors', '--allow-insecure-localhost'] }
			}
		}
		// ,{
		// 	name: 'firefox',
		// 	use: {
		// 		...devices['Desktop Firefox']
		// 	}
		// },
		// {
		// 	name: 'webkit',
		// 	use: {
		// 		...devices['Desktop Safari']
		// 	}
		// }

		/* Test against mobile viewports. */
		// {
		//   name: 'Mobile Chrome',
		//   use: {
		//     ...devices['Pixel 5'],
		//   },
		// },
		// {
		//   name: 'Mobile Safari',
		//   use: {
		//     ...devices['iPhone 12'],
		//   },
		// },

		/* Test against branded browsers. */
		// {
		//   name: 'Microsoft Edge',
		//   use: {
		//     channel: 'msedge',
		//   },
		// },
		// {
		//   name: 'Google Chrome',
		//   use: {
		//     channel: 'chrome',
		//   },
		// },
	],

	/* Folder for test artifacts such as screenshots, videos, traces, etc. */
	outputDir: 'e2e/test-results/',

	/* Run your local dev server before starting the tests */
	webServer: {
		command: 'dotnet run --project DotnetPlayground.Web/',
		url: baseUrl,
		timeout: 120 * 1000,
		reuseExistingServer: true,
		ignoreHTTPSErrors: true
	}
};

export default config;
