// @ts-check
import { test, expect } from '@playwright/test';

/**
 * Tests redirects to authorize requiring pages
 * @param {import('@playwright/test').APIRequestContext} request playwright request object
 * @param {string} pageUrl url to page
 */
async function notAllowedAndRedirectToLogin(/* page */request, pageUrl) {
	// await page.goto(pageUrl);

	// // Expects the URL to be Home because Game page redirect if no game present.
	// await expect(page).toHaveURL(/.*Identity\/Account\/Login.*/);

	// // Expect a title "to contain" a substring.
	// await expect(page).toHaveTitle(/Log in - Dotnet Core Playground/);

	// // Just login prompt
	// const body = page.locator('body');
	// await expect(body).toContainText(/Log in/);
	
	const response = await request.get(pageUrl, { maxRedirects: 0 });
	expect(response.status()).toBe(302);

	const locationHeader = response.headers()['location'];
	expect(locationHeader).toBeDefined();
	expect(locationHeader).toContain('Identity/Account/Login');
}

test.describe.configure({ mode: 'parallel' });

// test.use({ storageState: './e2e/storageStates/Anonymous-storageState.json', ignoreHTTPSErrors: true });
// Reset storage state for this file to avoid being authenticated
test.use({ storageState: { cookies: [], origins: [] }, ignoreHTTPSErrors: true });

test('Home as Anonymous', async ({ page }) => {
	await page.route("https://khdfgwsg62.ufs.sh/**", route => route.abort());//do not wait for heavy media file
	await page.goto('InkBall/Home');

	// Expect a title "to contain" a substring.
	await expect(page).toHaveTitle(/InkBall Game - Dotnet Core Playground/);

	//Not logged-in message
	const welcome = page.locator('p.inkhome');
	await expect(welcome).toContainText(/You are not logged in ... or allowed 😅/);
});

test('Game page as Anonymous with redirect to LogIn', async ({ request }) => {
	await notAllowedAndRedirectToLogin(request, 'InkBall/Game');
});

test('GamesList page as Anonymous with redirect to LogIn', async ({ request }) => {
	await notAllowedAndRedirectToLogin(request, 'InkBall/GamesList');
});

test('Highscores page as Anonymous with redirect to LogIn', async ({ request }) => {
	await notAllowedAndRedirectToLogin(request, 'InkBall/Highscores');
});


//No use in that really
test('NotExisting page as Anonymous with redirect to LogIn', async ({ request }) => {
	const resp = await request.get('InkBall/NotExisting', { maxRedirects: 0 });

	// Expects the URL to be Home because Game page redirect if no game present.
	await expect(resp?.status()).toBe(404);
});


test('Locale test - pl lang', async ({ browser }) => {
	const page = await browser.newPage({ locale: 'pl' });

	await page.route("https://khdfgwsg62.ufs.sh/**", route => route.abort());//do not wait for heavy media file
	await page.goto('InkBall/Home');

	const flag_img = page.locator('#langDropdown > button > img');
	await expect(flag_img).toHaveAttribute('alt', 'Polski');

	//Not logged-in message
	const welcome = page.locator('p.inkhome');
	await expect(welcome).toContainText(/Nie jesteś zalogoway ... albo uprawniony 😅/);
});
