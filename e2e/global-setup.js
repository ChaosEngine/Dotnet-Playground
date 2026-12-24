/* eslint-disable no-console */
import fs from 'node:fs/promises';
import { test as setup, expect } from '@playwright/test';
import { FixtureUsers } from './TwoUsersFixtures';

const STORAGE_STATE_MAX_AGE_MS = 10 * (24 * 60 * 60 * 1000);

async function needsFreshStorageState(baserUrlOrigin, storageStateFile) {
	let overwriteStorageStateFileMessage = undefined;
	try {
		//check if storage state file exists and is not too old
		const fileStats = await fs.stat(storageStateFile);
		const is_storage_cookie_too_old = Date.now() - fileStats.mtimeMs > STORAGE_STATE_MAX_AGE_MS;
		if (is_storage_cookie_too_old)
			overwriteStorageStateFileMessage = "Storage cookie created more than 10 days";
		else {
			//read storage state file and check if it contains origins.origin and compare this with baseURL
			const storageStateContent = await fs.readFile(storageStateFile, { encoding: 'utf-8' });
			const storageStateJson = JSON.parse(storageStateContent);
			const originMatchesBaseUrl = storageStateJson.origins?.some(origin => origin.origin === baserUrlOrigin);
			if (!originMatchesBaseUrl)
				overwriteStorageStateFileMessage = "Storage state origin does not match baseURL";
		}
	} catch (error) {
		if (error.code === 'ENOENT')
			overwriteStorageStateFileMessage = null;
		else if (error instanceof SyntaxError)
			overwriteStorageStateFileMessage = "Storage state is invalid JSON";
		else
			throw error;
	}
	if (overwriteStorageStateFileMessage !== undefined) {
		//create or overwrite storage state file
		await fs.writeFile(storageStateFile, '{}');
		if (overwriteStorageStateFileMessage)
			console.warn(overwriteStorageStateFileMessage);
		return true;
	}
	return false;
}

async function signInUser(browser, storageStateFile, locale, user) {
	const page = await browser.newPage({ ignoreHTTPSErrors: true, storageState: storageStateFile, locale });
	const context = page.context();

	if (user.email && user.password) {
		const loginUrl = 'Identity/Account/Login';
		await page.goto(loginUrl);
		await page.locator('input[name="Input.Email"]').fill(user.email);
		await page.locator('input[name="Input.Password"]').fill(user.password);
		await page.locator('form#account button[type=submit]').click();
		await expect(page).not.toHaveURL(loginUrl);
	}

	await context.storageState({ path: storageStateFile });
	await context.close();
}

setup('Setup storage states', async ({ browser, baseURL, storageState, locale }) => {
	await fs.mkdir(storageState, { recursive: true });//make sure storage state dir exists

	const baserUrlOrigin = new URL(baseURL).origin;

	for (const user of FixtureUsers) {
		const storageStateFile = `${storageState}${user.userName}-storageState.json`;

		if (await needsFreshStorageState(baserUrlOrigin, storageStateFile))
			await signInUser(browser, storageStateFile, locale, user);
	}
});
