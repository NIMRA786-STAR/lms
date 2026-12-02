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
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }

        html, body, .certificate, .certificate * {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          color-adjust: exact !important;
        }

        body {
          font-family: 'Georgia', 'Times New Roman', serif;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          background: #f5f7fa;
          padding: 20px;
        }

        .certificate {
          border: 12px double #667eea;
          padding: 60px 80px;
          text-align: center;
          background: linear-gradient(135deg, #ffffff 0%, #f0f4ff 100%);
          max-width: 900px;
          position: relative;
        }

        .certificate::before {
          content: '';
          position: absolute;
          inset: 20px;
          border: 2px solid #764ba2;
          pointer-events: none;
        }

        .accent-bar {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 8px;
          background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
        }

        .trophy {
          font-size: 60px;
          margin-bottom: 20px;
          background: linear-gradient(135deg, #f59e0b, #d97706);
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        h1 {
          font-size: 2.8rem;
          letter-spacing: 4px;
          margin-bottom: 10px;
          text-transform: uppercase;
          background: linear-gradient(135deg, #667eea, #764ba2);
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        h2 {
          color: #764ba2;
          font-size: 1.3rem;
          margin-bottom: 40px;
          font-weight: normal;
        }

        p {
          font-size: 1.1rem;
          color: #444;
          margin: 10px 0;
        }

        .name {
          font-size: 2.2rem;
          margin: 30px 0;
          font-weight: bold;
          color: #1a202c;
          border-bottom: 2px solid #667eea;
          display: inline-block;
          padding-bottom: 10px;
        }

        .course {
          font-size: 1.6rem;
          font-weight: bold;
          margin: 20px 0;
          background: linear-gradient(135deg, #667eea, #764ba2);
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .score {
          display: inline-block;
          color: white;
          padding: 10px 24px;
          border-radius: 20px;
          font-weight: bold;
          margin: 20px 0;
          background: linear-gradient(135deg, #48bb78, #38a169);
        }

        .meta {
          margin-top: 50px;
          display: flex;
          justify-content: space-between;
          font-size: 0.9rem;
          color: #666;
          padding-top: 20px;
          border-top: 1px solid #e2e8f0;
        }
      </style>
    </head>
    <body>
      <div class="certificate">
        <div class="accent-bar"></div>
        <div class="trophy">🏆</div>
        <h1>Certificate</h1>
        <h2>of Completion</h2>
        <p>This is to certify that</p>
        <div class="name">${esc(studentName)}</div>
        <p>has successfully completed the course</p>
        <div class="course">${esc(courseTitle)}</div>
        <div class="score">Score: ${esc(score)}%</div>
        <div class="meta">
          <span>Certificate ID: ${esc(certificateId)}</span>
          <span>Issued: ${esc(issuedDate)}</span>
        </div>
      </div>
    </body>
    </html>
  `;

  let browser;
const remotePath = process.env.CHROMIUM_REMOTE_EXEC_PATH;
const localPath = process.env.CHROMIUM_LOCAL_EXEC_PATH;

if (remotePath) {
  // Vercel / Production: remote Chromium binary download karein
  browser = await puppeteer.launch({
    args: chromium.args,
    executablePath: await chromium.executablePath(remotePath),
    headless: chromium.headless,
    defaultViewport: chromium.defaultViewport,
  });
} else if (localPath) {
  // Local development: apna installed Chrome use karein
  browser = await puppeteer.launch({
    executablePath: localPath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
} else {
  throw new Error('Missing Chromium path: set CHROMIUM_REMOTE_EXEC_PATH or CHROMIUM_LOCAL_EXEC_PATH');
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