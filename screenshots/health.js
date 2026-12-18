// Health check run before every scene: the extension must still be loaded.
try {
  await assertExtensionLoaded();
  return 'ok';
} catch (error) {
  return error.message;
}
