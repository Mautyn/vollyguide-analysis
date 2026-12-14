const { chromium } = require("playwright");
(async () => {
  let browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    let p = await browser.newPage({ viewport: { width: 1366, height: 840 } });
    p.on("pageerror", console.error);
    p.setDefaultTimeout(4000);
    await p.goto("http://localhost:5173", { waitUntil: "networkidle" });
    await p.click("#play");
    await p.waitForTimeout(500);
    await p.click("#play");
    await p.setViewportSize({ width: 375, height: 812 });
    console.log(await p.evaluate(() => document.body.scrollWidth));
    await p.setInputFiles("#file", process.argv[2]);
    await p.waitForSelector("video");
    await p.getByText("60:00", { exact: false }).waitFor();
    await p.click("#model");
    async function hit(selector, x, y) {
      let b = await p.locator(selector).boundingBox();
      await p.mouse.click(b.x + x * b.width, b.y + y * b.height);
    }
    await hit("#sample", 0.26, 0.32);
    await hit("#sample", 0.7, 0.32);
    await p.click("dialog .primary");
    await p.waitForSelector("#corners");
    await p.selectOption("#layout", "single");
    for (let [x, y] of [
      [0.05, 0.05],
      [0.95, 0.05],
      [0.95, 0.95],
      [0.05, 0.95],
    ])
      await hit("#corners", x, y);
    await p.click("dialog .primary");
    await p.getByText("Pozycje szacunkowe", { exact: false }).waitFor();
    await p.click("#add");
    await p.fill("#desc", "As");
    await p.selectOption("#point", "1");
    await p.click("dialog .primary");
    await p.locator("#score b").first().getByText("1").waitFor();
    await p.click("#players");
    await p.click(".person");
    await p.click(".action");
    await p.click("#review");
    await p.waitForTimeout(800);
    await p.waitForFunction(
      () => document.querySelector("video").currentTime > 0,
    );
  } finally {
    await browser.close();
  }
})();
