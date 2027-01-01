export const settings = (page, name) => page.getByRole('tab', { name, exact: true })

export async function addElement(page, kind, placement = 'page') {
  const dialog = page.getByRole('dialog', { name: 'Add element', exact: true })
  await page.getByRole('button', { name: 'Add element', exact: true }).click()
  await dialog.getByRole('searchbox', { name: 'Search elements' }).fill(kind)
  await dialog.locator(`button[data-kind="${kind}"]`).click()
  await dialog.getByRole('combobox', { name: 'Place element' }).selectOption(placement)
  await dialog.getByRole('button', { name: 'Add element', exact: true }).click()
  await dialog.waitFor({ state: 'hidden' })
}
