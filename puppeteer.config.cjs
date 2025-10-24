// Smazat/zakomentovat pro úpravy na locallhostu
// Tento soubor musí být pro render.com
const { join } = require('path');

/**
 * @type {import('puppeteer').Configuration}
 */
module.exports = {
    cacheDirectory: join(__dirname, '.cache', 'puppeteer')
};
