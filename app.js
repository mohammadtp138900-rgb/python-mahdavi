(() => {
  const form = document.getElementById("vote-form");
  const statusBox = document.getElementById("status");
  const yesCount = document.getElementById("yes-count");
  const noCount = document.getElementById("no-count");
  const totalCount = document.getElementById("total-count");
  const yesBar = document.getElementById("yes-bar");
  const noBar = document.getElementById("no-bar");
  let selectedVote = null;

  const configured = window.SUPABASE_URL && window.SUPABASE_ANON_KEY &&
    !window.SUPABASE_URL.includes("YOUR_") && !window.SUPABASE_ANON_KEY.includes("YOUR_");
  const db = configured && window.supabase
    ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY)
    : null;

  function message(text, isError = false) {
    statusBox.textContent = text;
    statusBox.className = isError ? "status error" : "status";
  }

  function showCounts(data) {
    const yes = Number(data.yes_count || 0);
    const no = Number(data.no_count || 0);
    const total = yes + no;
    yesCount.textContent = yes.toLocaleString("fa-IR");
    noCount.textContent = no.toLocaleString("fa-IR");
    totalCount.textContent = total.toLocaleString("fa-IR");
    yesBar.style.width = total ? `${yes / total * 100}%` : "0%";
    noBar.style.width = total ? `${no / total * 100}%` : "0%";
  }

  async function refreshCounts() {
    if (!db) {
      yesCount.textContent = noCount.textContent = totalCount.textContent = "—";
      return;
    }
    const { data, error } = await db.rpc("get_poll_results");
    if (!error && data) showCounts(Array.isArray(data) ? data[0] : data);
  }

  form.querySelectorAll("button[data-vote]").forEach(button => {
    button.addEventListener("click", () => { selectedVote = button.dataset.vote; });
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!selectedVote) return;
    const first = document.getElementById("first-name").value.trim();
    const last = document.getElementById("last-name").value.trim();
    if (!first || !last) {
      message("لطفاً نام و نام خانوادگی را کامل وارد کنید.", true);
      return;
    }
    if (!db) {
      message("اتصال دیتابیس هنوز تنظیم نشده است. راهنمای README را انجام بده.", true);
      return;
    }
    const buttons = [...form.querySelectorAll("button")];
    buttons.forEach(b => b.disabled = true);
    message("در حال ثبت رأی شما...");
    const { data, error } = await db.rpc("submit_class_vote", {
      p_first_name: first,
      p_last_name: last,
      p_choice: selectedVote
    });
    buttons.forEach(b => b.disabled = false);
    if (error) {
      const duplicate = /already|duplicate|unique/i.test(error.message || "");
      message(duplicate ? "با این نام قبلاً رأی ثبت شده است." : "ثبت رأی انجام نشد. تنظیمات دیتابیس را بررسی کنید.", true);
      return;
    }
    message("رأی شما با موفقیت ثبت شد. ممنون از مشارکتت!");
    form.reset();
    selectedVote = null;
    if (data) showCounts(Array.isArray(data) ? data[0] : data);
    else await refreshCounts();
  });

  refreshCounts();
  if (db) setInterval(refreshCounts, 15000);
})();
