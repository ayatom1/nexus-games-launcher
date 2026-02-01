const fs = require('fs');
const pngToIco = require('png-to-ico');

async function convert() {
    try {
        const convertFn = typeof pngToIco === 'function' ? pngToIco : pngToIco.default;
        const buf = await convertFn('public/icon.png');
        fs.writeFileSync('public/icon.ico', buf);
        console.log('Successfully created public/icon.ico');
    } catch (e) {
        console.error(e);
    }
}

convert();
