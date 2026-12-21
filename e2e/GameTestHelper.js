
export class GameTestHelper {

	/**
	 * Creates an instance of GameTestHelper.
	 * @param {import('@playwright/test').Expect} expect expect object from test
	 */
	constructor(expect) {
		this.expect = expect;
	}

	/**
	 * Waits until the game board and status area are initialized.
	 * @param {import('@playwright/test').Page} page playwright page
	 * @returns {Promise<import('@playwright/test').Locator>} game board locator
	 */
	async waitForBoard(page) {
		const svg = page.locator('svg#screen');
		await this.expect(svg).toBeVisible();
		await this.expect(page.locator('#gameStatus')).not.toBeEmpty();
		await this.expect(page.locator('#SurrenderButton')).toBeEnabled();
		return svg;
	}

	/**
	 * Waits until a player can make a move.
	 * @param {{page: import('@playwright/test').Page, userName: string}} player player fixture
	 */
	async waitForMyTurn(player) {
		await this.waitForBoard(player.page);
		await this.expect(player.page.locator('svg#screen')).toHaveCSS('cursor', 'crosshair');
	}

	/**
	 * tests that user is logged in and "no active game" alert is visible
	 * @param {import('@playwright/test').Page} page playwright page
	 * @param {string} userName str
	 */
	async testLoggedInAndNoGameAlert(page, userName) {
		await page.goto('InkBall/Game');

		// Example locator pointing to "Welcome User" greeting.
		const greeting = page.locator('p.inkhome');
		await this.expect(greeting).toBeVisible();
		await this.expect(greeting).toHaveText(`Welcome ${userName}`);

		// create a locator
		const span = page.locator('text=No active game for you');
		const divAlert = span.locator('..');

		// Expect an attribute "to be strictly equal" to the value.
		await this.expect(divAlert).toHaveAttribute('class', 'alert alert-dismissible fade show inkhome alert-success');

		const btnClose = divAlert.locator('button');
		await btnClose.click();
		await this.expect(divAlert).toBeHidden();

		// await page.screenshot({ path: `./e2e/screenshot-${userName}.png` });
	}

	delay = ms => new Promise(resolve => setTimeout(resolve, ms));

	/**
	 * Gets random number in range: min(inclusive) - max (exclusive)
	 * @param {number} min - from(inclusive)
	 * @param {number} max - to (exclusive)
	 * @returns {number} random number
	 */
	getRandomInt = (min, max) => {
		min = Math.max(0, Math.min(min, max));
		max = Math.max(0, Math.max(max, min));
		min = Math.ceil(min);
		max = Math.floor(max);
		return Math.floor(Math.random() * (max - min)) + min; //The maximum is exclusive and the minimum is inclusive
	};

	testPointExistenceForPlayer = async (player, x, y) => {
		await this.expect(player.page.locator(`svg#screen > circle[cx="${x}"][cy="${y}"]`)).toBeVisible();
	};

	putPointForPlayer = async (player, x, y, otherPlayer = undefined) => {
		const svg = await this.waitForBoard(player.page);
		const lineMode = await player.page.locator('#StopAndDraw').getAttribute('data-i18n') === 'ib:game.drawDot';
		const lineStateLocator = svg.locator('polyline[data-id], circle[data-status="POINT_STARTING"], circle[data-status="POINT_IN_PATH"], circle[data-status^="POINT_OWNED_BY_"]');
		const getLineState = async locator => await locator.evaluateAll(elements =>
			elements.map(element => element.outerHTML).join('|').length
		);
		const beforeLineState = lineMode ? await getLineState(lineStateLocator) : 0;
		let otherLineState = 0;
		let otherLineStateLocator;
		if (lineMode && otherPlayer) {
			const otherSvg = await this.waitForBoard(otherPlayer.page);
			otherLineStateLocator = otherSvg.locator('polyline[data-id], circle[data-status="POINT_STARTING"], circle[data-status="POINT_IN_PATH"], circle[data-status^="POINT_OWNED_BY_"]');
			otherLineState = await getLineState(otherLineStateLocator);
		}

		await svg.click({ position: { x: x * 16, y: y * 16 } });

		if (lineMode) {
			if (beforeLineState === 0) {
				await this.expect(player.page.locator('#StopAndDraw')).toBeDisabled();
			}
			else {
				await this.expect.poll(async () => await getLineState(lineStateLocator)).not.toBe(beforeLineState);
				if (otherLineStateLocator)
					await this.expect.poll(async () => await getLineState(otherLineStateLocator)).not.toBe(otherLineState);
			}
		}
		else {
			const point = svg.locator(`circle[cx="${x}"][cy="${y}"][data-status^="POINT_FREE_"]`);
			await this.expect(point).toBeVisible();
		}

		if (otherPlayer) {
			const otherSvg = await this.waitForBoard(otherPlayer.page);
			if (!lineMode)
				await this.expect(otherSvg.locator(`circle[cx="${x}"][cy="${y}"][data-status^="POINT_FREE_"]`)).toBeVisible();
		}
	};

	/**
	 * Clicks on svg element in given coordinates and expects that point is created for player
	 * @param {import('@playwright/test').Locator} svgElement Playwright locator for svg element
	 * @param {number} x X coordinate
	 * @param {number} y Y coordinate
	 */
	svgClick = async (svgElement, x, y) => {
		const beforePlayerCircles = await svgElement.locator(`circle[data-status^="POINT"]`).count();

		await svgElement.click({ position: { x: x * 16, y: y * 16 } });
		await this.expect(svgElement.locator(`circle[cx="${x}"][cy="${y}"][data-status^="POINT_"]`)).toBeVisible();

		const afterPlayerCircles = await svgElement.locator(`circle[data-status^="POINT"]`).count();
		this.expect(afterPlayerCircles).toBeGreaterThanOrEqual(beforePlayerCircles);
	};


	/**
	 * tests that user is logged in and "no active game" alert is visible
	 * @param {import('@playwright/test').Page} page playwright page
	 */
	async testLoggedInGamesList(page) {
		await page.goto('InkBall/GamesList');

		const legend = page.locator('text=New game creation');
		await this.expect(legend).toBeVisible();

		const btnNewGame = page.locator('button[type=submit]', { hasText: 'New game' });
		await this.expect(btnNewGame).toHaveClass("btn btn-primary");
		await this.expect(btnNewGame).toBeVisible();
	}

	/**
	 * Creates new game from home page
	 * @param {import('@playwright/test').Page} player playwright page
	 * @param {string} gameTypeStr gateTypeStr
	 * @param {string} boardSizeStr boardSizeStr
	 * @param {boolean} ai if true, AI opponent is requested - 1 player game
	 */
	async createGameFromHome(player, gameTypeStr = 'First capture wins', boardSizeStr = '20 x 26', ai = false) {
		await player.page.goto('InkBall/Home');

		const selGameType = player.page.locator('select#GameType');
		await selGameType.selectOption({ label: gameTypeStr });

		const selBoardSize = player.page.locator('select#BoardSize');
		await selBoardSize.selectOption({ label: boardSizeStr });

		if (ai === true) {
			const selectAI = player.page.locator('input#CpuOponent');
			await selectAI.check();
		}

		//P1 creates new game and going into waiting-listening mode
		const btnNewGame = player.page.locator('button[type=submit]', { hasText: 'New game' });
		// await expect(btnNewGame).toBeVisible();

		await btnNewGame.click();
		await this.expect(player.page).toHaveURL(/.*InkBall\/Game/);
		await this.waitForBoard(player.page);
		await this.expect(player.page.locator('#gameStatus')).not.toBeEmpty();
	}

	/**
	 * Joins an existing game created by another player
	 * @param {import('@playwright/test').Page} player playwright page
	 * @param {string} otherPlayerNameWithGameToJoin name of the other player with the game to join
	 */
	async joinCreatedGame(player, otherPlayerNameWithGameToJoin = 'Playwright1') {
		await player.page.goto('InkBall/GamesList');

		const btnJoin = await player.page.locator('td.gtd', { hasText: otherPlayerNameWithGameToJoin })
			.locator('..')
			.locator('button[type=submit]', { hasText: 'Join' });
		await this.expect(btnJoin).toBeVisible();
		await this.expect(btnJoin).toBeEnabled();

		await btnJoin.click();
		await this.expect(player.page).toHaveURL(/.*InkBall\/Game/);
		await this.waitForBoard(player.page);
		await this.expect(player.page.locator('#Player2Name')).not.toHaveText('???');
	}

	/**
	 * Surrenders or cancels the current game
	 * @param {import('@playwright/test').Page} player playwright page
	 */
	async surrenderOrCancelGame(player) {
		const btnCancel = player.page.locator('button[type=submit]#SurrenderButton');
		await this.expect(btnCancel).toBeVisible();

		await btnCancel.click();
		await this.expect(player.page).not.toHaveURL(/.*InkBall\/Game/);
	}

	/**
	 * Starts drawing a line on the game board
	 * @param {import('@playwright/test').Page} player playwright page
	 */
	async startDrawingLine(player) {
		const btnStopAndDraw = player.page.locator('button[type=button]#StopAndDraw');
		await this.expect(btnStopAndDraw).toBeVisible();
		await this.expect(btnStopAndDraw).toBeEnabled();

		await btnStopAndDraw.click();
		await this.expect(btnStopAndDraw).toBeDisabled();
		await this.expect(btnStopAndDraw).toHaveAttribute('data-i18n', 'ib:game.drawDot');
	}

	/**
	 * Verifies that the player has won the game. Finally get back to GamesList page
	 * @param {import('@playwright/test').Page} player playwright page
	 * @param {string} message winning message
	 */
	async verifyWin(player, message = 'And the winner is... red.') {
		const legend1 = player.page.locator('div.modal-body', { hasText: message });
		await this.expect(legend1).toBeVisible();

		const modal = player.page.locator('#divModal');
		const btnModalClose1 = modal.locator('button[data-bs-dismiss="modal"]', { hasText: 'Close' }).last();
		await this.expect(btnModalClose1).toBeVisible();
		await btnModalClose1.click();
		await this.expect(modal).toBeHidden();

		await player.page.waitForLoadState(); // The promise resolves after 'load' event.
		await this.expect(player.page).toHaveURL(/.*InkBall\/GamesList/);
	}

	/**
	 * Sends a chat message from one player to another
	 * @param {import('@playwright/test').Page} fromPlayer playwright page of the sender
	 * @param {import('@playwright/test').Page} toPlayer playwright page of the receiver
	 * @param {string} message chat message
	 */
	async chatPlayerToPlayer(fromPlayer, toPlayer, message) {
		const input = fromPlayer.page.locator('#messageInput');
		const sendButton = fromPlayer.page.locator('button#sendButton');
		await this.expect(input).toBeEnabled();
		await input.fill(message);
		await this.expect(sendButton).toBeEnabled();
		await sendButton.click();

		const p2_liMessagesList = toPlayer.page.locator('#messagesList', { hasText: message });
		await this.expect(p2_liMessagesList).toBeVisible();
	}
}
