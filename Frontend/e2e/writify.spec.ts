import { expect, test, type Page } from '@playwright/test';

let count = 0;
const signUp = async (page: Page) => {
  const email = `e2e-${Date.now()}-${test.info().workerIndex}-${++count}@example.com`;
  await page.goto('/signup');
  await page.getByPlaceholder('Full name').fill('Test User');
  await page.getByPlaceholder('Email').fill(email);
  await page.getByPlaceholder(/^Password/).fill('secret1');
  await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(page).toHaveURL(/dashboard/);
  return email;
};

test('summarizes text and updates the credit balance', async ({ page }) => {
  await signUp(page);
  await page.getByRole('link', { name: 'Summarize' }).click();
  await expect(page.getByTestId('credits')).toHaveText('10');

  await page.getByLabel('Text to summarize').fill('A long paragraph about a project.');
  await page.getByRole('button', { name: /Summarize/ }).click();

  await expect(page.getByRole('button', { name: 'Summarizing...' })).toBeDisabled();
  await expect(page.getByLabel('Summary', { exact: true })).toContainText('This is a test summary.');
  await expect(page.getByTestId('credits')).toHaveText('9');
});

test('a timeout keeps the text and the credit, and can be retried', async ({ page }) => {
  await signUp(page);
  await page.goto('/summarize');
  const text = page.getByLabel('Text to summarize');
  await text.fill('Please [timeout] this');
  await page.getByRole('button', { name: /Summarize/ }).click();

  await expect(page.getByRole('alert')).toHaveText('The request timed out. Try again.');
  await expect(text).toHaveValue('Please [timeout] this');
  await expect(page.getByRole('button', { name: /Summarize/ })).toBeEnabled();
  await page.reload();
  await expect(page.getByTestId('credits')).toHaveText('10');
});

test('blank text is explained', async ({ page }) => {
  await signUp(page);
  await page.goto('/summarize');
  await page.getByRole('button', { name: /Summarize/ }).click();
  await expect(page.getByRole('alert')).toHaveText('Enter some text to summarize.');
});

test('an expired session asks the user to sign in', async ({ page }) => {
  await signUp(page);
  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('writify-auth')!);
    saved.state.token = 'expired';
    localStorage.setItem('writify-auth', JSON.stringify(saved));
  });
  await page.goto('/summarize');
  await expect(page).toHaveURL(/login/);
  await expect(page.getByText('Your session has expired. Please sign in again.')).toBeVisible();
});

test('login rejects a wrong password and accepts the right one', async ({ page }) => {
  const email = await signUp(page);
  await page.getByRole('button', { name: 'Logout' }).click();
  await page.getByPlaceholder('Email').fill(email);
  await page.getByPlaceholder('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText('Invalid credentials');
  await page.getByPlaceholder('Password').fill('secret1');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/dashboard/);
});

test('documents can be saved and reopened from the dashboard', async ({ page }) => {
  await signUp(page);
  await page.getByRole('link', { name: 'New document' }).click();
  await page.getByLabel('Document title').fill('My doc');
  await page.getByLabel('Document content').fill('Hello');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved');
  await page.getByRole('link', { name: 'Dashboard' }).click();
  await page.getByRole('link', { name: /My doc/ }).click();
  await expect(page.getByLabel('Document content')).toHaveValue('Hello');
});
