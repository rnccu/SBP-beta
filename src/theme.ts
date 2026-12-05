// 跟隨系統的淺色／深色設定；外層若指定 data-theme="dark|light" 則以它為準
export function followTheme() {
  const root = document.documentElement;
  const mq = matchMedia("(prefers-color-scheme: dark)");
  const apply = () => {
    const forced = root.dataset.theme;
    root.classList.toggle("dark", forced ? forced === "dark" : mq.matches);
  };
  apply();
  mq.addEventListener("change", apply);
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
}
