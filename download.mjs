const repo = "davidpieksma23-ship-it/penny";
const asset = tag => `https://github.com/${repo}/releases/download/${tag}/Penny-${tag}.apk`;

export function latestDownload(load = fetch) {
  let last = asset("v3.3.60"), expires = 0, pending;
  async function refresh() {
    try {
      const response = await load(`https://api.github.com/repos/${repo}/releases/latest`, {
        headers: {"User-Agent":"Penny-download"},
        signal: AbortSignal.timeout(4500)
      });
      if (!response.ok) return last;
      const {tag_name:tag, assets} = await response.json();
      if (/^v\d+\.\d+\.\d+$/.test(tag) &&
          assets.some(a => a.state === "uploaded" && a.browser_download_url === asset(tag))) {
        last = asset(tag);
      }
    } catch {
      // Keep serving the last published build during a GitHub API outage.
    } finally {
      expires = Date.now() + 120000;
    }
    return last;
  }
  return () => Date.now() < expires ? last :
    (pending ??= refresh().finally(() => { pending = undefined; }));
}
