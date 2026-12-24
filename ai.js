async function askAI() {
    const input = document.getElementById("aiInput");
    const messages = document.getElementById("aiMessages");
    const question = String(input?.value || "").trim();
    if (!question || !messages) return;

    const userBubble = document.createElement("div");
    userBubble.className = "my-msg";
    userBubble.textContent = question;
    messages.appendChild(userBubble);
    input.value = "";

    const q = question.toLowerCase();
    let answer = "I can help with your savings, group totals, rankings, member count and association leadership.";
    const money = value => "KSh " + Number(value || 0).toLocaleString("en-KE", { maximumFractionDigits: 2 });
    const rowOf = data => Array.isArray(data) ? (data[0] || {}) : (data || {});

    try {
        await window.waitForRihulaDb();
        const user = JSON.parse(localStorage.getItem("loggedUser") || "null");
        if (!user?.phone) throw new Error("Please sign in again to use the RIHULA assistant.");

        if (["hello", "hi", "good morning", "good afternoon"].some(word => q.includes(word))) {
            answer = `Hello ${user.name || "Member"}! How can I help you today?`;
        } else if (q.includes("my rank") || q.includes("ranking")) {
            const { data, error } = await db.rpc("get_member_rank", { p_phone: String(user.phone) });
            if (error) throw error;
            const rank = Number(data || 0);
            const { data: financeData, error: financeError } = await db.rpc("get_member_finance", { p_phone: String(user.phone) });
            if (financeError) throw financeError;
            const finance = rowOf(financeData);
            answer = rank > 0
                ? `🏆 ${user.name || "You"}, your current rank is #${rank}. Your net savings are ${money(finance.net_savings)}.`
                : "I couldn't find your contribution record yet.";
        } else if (q.includes("my savings") || q.includes("how much have i saved") || q.includes("how much have i contributed")) {
            const { data, error } = await db.rpc("get_member_finance", { p_phone: String(user.phone) });
            if (error) throw error;
            const finance = rowOf(data);
            answer = `You have contributed ${money(finance.contributions)}, withdrawn ${money(finance.withdrawals)}, and your net savings are ${money(finance.net_savings)}.`;
        } else if (q.includes("goal") || q.includes("goal progress")) {
            const { data, error } = await db.rpc("get_member_finance", { p_phone: String(user.phone) });
            if (error) throw error;
            const finance = rowOf(data);
            const saved = Number(finance.contributions || 0);
            const goal = Math.max(1, Number(user.goal || 5000));
            const percent = Math.round(saved / goal * 100);
            answer = `You have contributed ${money(saved)} toward your goal of ${money(goal)}. Progress: ${percent}%.`;
        } else if (q.includes("group savings") || q.includes("group balance")) {
            const { data, error } = await db.rpc("get_group_finance");
            if (error) throw error;
            const group = rowOf(data);
            answer = `Current group net savings are ${money(group.net_savings)} (contributions ${money(group.contributions)} less withdrawals ${money(group.withdrawals)}).`;
        } else if (q.includes("how many members") || q.includes("total members")) {
            const { data, error } = await db.rpc("get_public_association_stats");
            if (error) throw error;
            answer = `RIHULA currently has ${Number(data?.total_members || 0).toLocaleString("en-KE")} active or approved members.`;
        } else if (q.includes("top contributor") || q.includes("number 1") || q.includes("who is leading")) {
            const { data, error } = await db.rpc("get_public_finance_leaderboard");
            if (error) throw error;
            const top = (data || [])[0];
            answer = top ? `${top.member_name || "The top member"} is currently ranked #${top.member_rank} with net savings of ${money(top.net_savings)}.` : "There is no leaderboard data yet.";
        } else if (["chairman", "secretary", "treasurer", "organiser", "organizer"].some(role => q.includes(role))) {
            const role = q.includes("chairman") ? ["chairman", "chairperson"] : q.includes("secretary") ? ["secretary"] : q.includes("treasurer") ? ["treasurer"] : ["organiser", "organizer"];
            const { data, error } = await db.from("leadership").select("name,position");
            if (error) throw error;
            const leader = (data || []).find(item => role.includes(String(item.position || "").toLowerCase().trim()));
            answer = leader ? `${leader.position}: ${leader.name}.` : "I couldn't find that leadership position in the current RIHULA directory.";
        }
    } catch (error) {
        console.error("RIHULA assistant error:", error);
        answer = error?.message || "I couldn't retrieve that information right now. Please try again.";
    }

    const answerBubble = document.createElement("div");
    answerBubble.className = "other-msg";
    answerBubble.textContent = answer;
    messages.appendChild(answerBubble);
    messages.scrollTop = messages.scrollHeight;
}
