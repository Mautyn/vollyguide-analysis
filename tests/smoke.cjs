const assert = require("node:assert/strict");
const { chromium } = require("playwright");
(async () => {
  let browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    let p = await browser.newPage({ viewport: { width: 1366, height: 840 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (!r.ok() && r.status() >= 400) errors.push(r.url());
    });
    p.setDefaultTimeout(4000);
    await p.goto(process.env.APP_URL || "http://localhost:5173", {
      waitUntil: "networkidle",
    });
    assert.equal(
      await p.evaluate(() => getComputedStyle(document.body).backgroundColor),
      "rgb(11, 14, 19)",
    );
    assert.equal(await p.locator("#list .event").count(), 12);
    await p.waitForSelector("#play svg");
    assert.ok(
      await p.evaluate(() =>
        document
          .querySelector("canvas")
          .getContext("2d")
          .getImageData(
            0,
            0,
            document.querySelector("canvas").width,
            document.querySelector("canvas").height,
          )
          .data.some((x) => x > 0),
      ),
    );
    await p.click("#play");
    await p.waitForTimeout(500);
    await p.click("#play");
    await p.setViewportSize({ width: 375, height: 812 });
    assert.equal(await p.evaluate(() => document.body.scrollWidth), 375);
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
    await p.click("dialog[open] .primary");
    await p.waitForSelector("#corners");
    await p.selectOption("#layout", "single");
    await p.click("#plus");
    await p.locator("#viewport").click({ position: { x: 80, y: 60 } });
    const pixel = async () =>
      (await p.innerText("#pixel"))
        .match(/(\d+), (\d+) px/)
        .slice(1)
        .map(Number);
    const [px, py] = await pixel();
    await p.keyboard.press("ArrowRight");
    assert.deepEqual(await pixel(), [px + 1, py]);
    await p.click("#fit");
    assert.deepEqual(await pixel(), [px + 1, py]);
    await p.click("#undo");
    for (let [x, y] of [
      [0.05, 0.05],
      [0.95, 0.05],
      [0.95, 0.95],
      [0.05, 0.95],
    ])
      await hit("#corners", x, y);
    await p.click("dialog[open] .primary");
    await p.getByText("Pozycje szacunkowe", { exact: false }).waitFor();
    await p.click("#add");
    await p.fill("#desc", "As");
    await p.selectOption("#point", "1");
    await p.click("dialog[open] .primary");
    await p.locator("#score b").first().getByText("1").waitFor();
    await p.click("#players");
    await p.click(".person");
    await p.click(".action");
    await p.click("#review");
    await p.waitForTimeout(800);
    await p.waitForFunction(
      () => document.querySelector("video").currentTime > 0,
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
