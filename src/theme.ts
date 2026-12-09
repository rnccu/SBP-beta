// Figma「Open NCCU iOS」沒有深色模式，暫時固定淺色。
// 之後補上深色 token 時，把 DARK_ENABLED 改回 true 即恢復：跟隨系統設定，外層 data-theme="dark|light" 優先。
const DARK_ENABLED = false;

export function followTheme() {
  const root = document.documentElement;
  const mq = matchMedia("(prefers-color-scheme: dark)");
  const apply = () => {
    const forced = root.dataset.theme;
    const dark = forced ? forced === "dark" : mq.matches;
    root.classList.toggle("dark", DARK_ENABLED && dark);
  };
  apply();
  mq.addEventListener("change", apply);
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
}
