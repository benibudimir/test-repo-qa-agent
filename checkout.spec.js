// tests/checkout.spec.js
// E2E tests for the checkout flow

const { test, expect } = require('@playwright/test');

// TODO: move to config
const BASE_URL = 'https://ecommerce-demo.example.com';

test('user can log in', async ({ page }) => {
  await page.goto(BASE_URL + '/login');
  await page.locator('#username').fill('alice');
  await page.locator('#password').fill('hunter2');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2000); // give it time to load
  const url = page.url();
  expect(url).toContain('dashboard');
});

test('add item to cart and see cart count update', async ({ page }) => {
  await page.goto(BASE_URL + '/login');
  await page.locator('#username').fill('alice');
  await page.locator('#password').fill('hunter2');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2000);

  await page.goto(BASE_URL + '/products');
  await page.waitForTimeout(1000);
  await page.click('.product-card:first-child .add-to-cart-btn');
  await page.waitForTimeout(500);

  const cartCount = await page.locator('.cart-icon .badge').innerText();
  expect(cartCount).toBe('1'); // brittle: assumes cart was empty
});

test('checkout flow completes', async ({ page }) => {
  // login
  await page.goto(BASE_URL + '/login');
  await page.fill('#username', 'alice');
  await page.fill('#password', 'hunter2');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2000);

  // add to cart
  await page.goto(BASE_URL + '/products');
  await page.waitForTimeout(1000);
  await page.click('.product-card:first-child .add-to-cart-btn');
  await page.waitForTimeout(500);

  // go to cart
  await page.click('.cart-icon');
  await page.waitForTimeout(500);
  await page.click('#proceed-to-checkout');
  await page.waitForTimeout(500);

  // fill shipping form using fragile xpath
  await page.click("//input[@name='firstName']");
  await page.type("//input[@name='firstName']", 'Alice');
  await page.type("//input[@name='lastName']", 'Smith');
  await page.type("//input[@name='address']", '123 Main St');
  await page.type("//input[@name='city']", 'Vienna');
  await page.type("//input[@name='zip']", '1010');

  await page.click('#place-order');
  await page.waitForTimeout(3000);

  // very weak assertion — just checks page isn't blank
  const body = await page.locator('body').innerText();
  expect(body.length).toBeGreaterThan(0);
});

test('invalid coupon shows error', async ({ page }) => {
  await page.goto(BASE_URL + '/login');
  await page.fill('#username', 'alice');
  await page.fill('#password', 'hunter2');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2000);

  await page.goto(BASE_URL + '/cart');
  await page.fill('#coupon-input', 'INVALIDCODE');
  await page.click('#apply-coupon');
  await page.waitForTimeout(500);

  // no assertion on the actual error message content
  const errorVisible = await page.locator('.coupon-error').isVisible();
  expect(errorVisible).toBeTruthy();
});
