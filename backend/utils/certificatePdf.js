const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium-min');

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  );

const generateCertificatePdf = async ({
  studentName,
  courseTitle,
  score,
  certificateId,
  issuedDate,
}) => {
  const html = `...`; // aapka HTML same rahega, isme koi change nahi

  let browser;
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL) {
    // Vercel: remote Chromium binary download karein
    browser = await puppeteer.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(
        process.env.CHROMIUM_REMOTE_EXEC_PATH
      ),
      headless: chromium.headless,
      defaultViewport: chromium.defaultViewport,
    });
  } else {
    // Local development: apna installed Chrome use karein
    browser = await puppeteer.launch({
      executablePath: process.env.CHROMIUM_LOCAL_EXEC_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
  }

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0', timeout: 10000 });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      landscape: true,
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: '0.5in', right: '0.5in', bottom: '0.5in', left: '0.5in' },
    });

    console.log(`📄 PDF generated: ${pdfBuffer.length} bytes`);
    return pdfBuffer;
  } finally {
    await browser.close();
  }
};

module.exports = { generateCertificatePdf };