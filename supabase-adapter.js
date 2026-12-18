(function () {
  var base = "https://mgbustnqyiauodfinjbp.supabase.co";
  var key = "sb_publishable_dCqE_1llseFja1Wyo22MYg_xB3-0ICK";

  window.createSupabaseAdapter = function () {
    var token = null;
    var inviteToken = null;
    var listeners = {};
    var verifierKey = "nonsan-github-pkce";

    async function request(path, options, message) {
      options = options || {};
      var headers = { apikey: key };
      if (token) headers.Authorization = "Bearer " + token;
      Object.assign(headers, options.headers || {});
      var result = await fetch(base + path, Object.assign({}, options, { headers: headers }));
      if (!result.ok) throw new Error(message || "서버 요청에 실패했습니다.");
      return result;
    }

    async function refresh(name) {
      var listener = listeners[name];
      if (!listener) return;
      try {
        var rows = [], batch, limit = 100;
        do {
          var result = await request("/rest/v1/site_posts?select=*&collection=eq." + encodeURIComponent(name) + "&order=ts.desc,id.desc&limit=" + limit + "&offset=" + rows.length, {}, "게시글을 불러오지 못했습니다.");
          batch = await result.json();
          if (!Array.isArray(batch)) throw new Error("게시글 응답이 올바르지 않습니다.");
          rows = rows.concat(batch);
        } while (batch.length === limit);
        listener.success({ docs: rows.map(function (row) { return { id: row.id, data: function () { return row; } }; }) });
      } catch (error) {
        listener.failure(error);
      }
    }

    async function acceptSession(session) {
      if (!session || typeof session.access_token !== "string" || !session.access_token) throw new Error("로그인 응답이 올바르지 않습니다.");
      token = session.access_token;
      try {
        var result = await request("/rest/v1/rpc/is_site_admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }, "관리자 권한을 확인하지 못했습니다.");
        if (await result.json() !== true) throw new Error("관리자 권한이 없습니다.");
      } catch (error) {
        token = null;
        throw error;
      }
    }

    function collection(name) {
      if (name !== "posts" && name !== "community") throw new Error("지원하지 않는 게시판입니다.");
      return {
        onSnapshot: function (success, failure) {
          listeners[name] = { success: success, failure: failure };
          return refresh(name);
        },
        doc: function (id) {
          var path = "/rest/v1/site_posts?id=eq." + encodeURIComponent(id) + "&collection=eq." + encodeURIComponent(name);
          async function write(method, data) {
            var url = method === "POST" ? "/rest/v1/site_posts" : path;
            var options = { method: method, headers: { "Content-Type": "application/json", Prefer: method === "POST" ? "return=minimal" : "return=representation" } };
            if (data) options.body = JSON.stringify(method === "POST" ? Object.assign({}, data, { id: id, collection: name }) : data);
            var result = await request(url, options, "게시글을 저장하지 못했습니다.");
            if (method !== "POST") {
              var changed = await result.json();
              if (!Array.isArray(changed) || changed.length !== 1) throw new Error("변경할 게시글을 찾지 못했습니다.");
            }
            await refresh(name);
          }
          return {
            set: function (data) { return write("POST", data); },
            update: function (data) { return write("PATCH", data); },
            delete: function () { return write("DELETE"); },
          };
        },
      };
    }

    async function startSocialSignIn(provider) {
        var bytes = new Uint8Array(32);
        window.crypto.getRandomValues(bytes);
        var verifier = btoa(String.fromCharCode.apply(null, bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        var hash = new Uint8Array(await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
        var challenge = btoa(String.fromCharCode.apply(null, hash)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        window.sessionStorage.setItem(verifierKey, verifier);
        var params = new URLSearchParams({
          provider: provider,
          redirect_to: window.location.origin + window.location.pathname,
          code_challenge: challenge,
          code_challenge_method: "s256",
        });
        return base + "/auth/v1/authorize?" + params.toString();
    }

    async function finishSocialSignIn(code) {
        token = null;
        var verifier = window.sessionStorage.getItem(verifierKey);
        window.sessionStorage.removeItem(verifierKey);
        if (!verifier || typeof code !== "string" || !code) throw new Error("로그인을 다시 시작해 주세요.");
        var result = await request("/auth/v1/token?grant_type=pkce", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
        }, "소셜 로그인에 실패했습니다. 다시 시도해 주세요.");
        await acceptSession(await result.json());
    }

    return {
      collection: collection,
      submitCommunityPost: async function (data) {
        await request("/rest/v1/rpc/submit_community_post", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ p_board: data.board, p_title: data.title, p_author: data.author, p_content: data.content }),
        }, "게시글을 등록하지 못했습니다.");
        await refresh("community");
      },
      isSignedIn: function () { return !!token; },
      startGitHubSignIn: function () { return startSocialSignIn("github"); },
      startGoogleSignIn: function () { return startSocialSignIn("google"); },
      finishSocialSignIn: finishSocialSignIn,
      finishGitHubSignIn: finishSocialSignIn,
      cancelGitHubSignIn: function () { window.sessionStorage.removeItem(verifierKey); },
      signUpAdmin: async function (email, password) {
        var ready = await request("/rest/v1/rpc/admin_signup_ready", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
        }, "관리자 가입이 아직 준비되지 않았습니다.");
        if (await ready.json() !== true) throw new Error("관리자 가입이 아직 준비되지 않았습니다.");
        await request("/auth/v1/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email, password: password, data: { admin_request: true, admin_consent: true } }),
        }, "가입 요청을 보내지 못했습니다. 입력 정보와 연결 상태를 확인해 주세요.");
      },
      startInvitation: function (hash) {
        var params = new URLSearchParams(hash.replace(/^#/, ""));
        if (["invite", "recovery"].indexOf(params.get("type")) < 0 || !params.get("access_token")) return false;
        inviteToken = params.get("access_token");
        return true;
      },
      finishInvitation: async function (password) {
        if (!inviteToken) throw new Error("비밀번호 설정 링크가 만료되었습니다.");
        await request("/auth/v1/user", {
          method: "PUT",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + inviteToken },
          body: JSON.stringify({ password: password }),
        }, "비밀번호를 설정하지 못했습니다. 링크와 연결 상태를 확인해 주세요.");
        inviteToken = null;
      },
      upload: async function (file) {
        var signatures = {
          "application/pdf": [37, 80, 68, 70, 45],
          "image/png": [137, 80, 78, 71, 13, 10, 26, 10],
          "image/jpeg": [255, 216, 255],
          "image/gif": [71, 73, 70, 56],
          "image/webp": [82, 73, 70, 70],
        };
        var signature = signatures[file.type];
        if (!signature || file.size <= 0 || file.size > 50 * 1024 * 1024) throw new Error("파일 형식이 올바르지 않습니다.");
        var bytes = new Uint8Array(await file.arrayBuffer());
        if (signature.some(function (value, index) { return bytes[index] !== value; }) ||
            (file.type === "image/webp" && (bytes[8] !== 87 || bytes[9] !== 69 || bytes[10] !== 66 || bytes[11] !== 80))) {
          throw new Error("파일 형식이 올바르지 않습니다.");
        }
        var result = await request("/functions/v1/upload-site-post", {
          method: "POST", headers: { "Content-Type": file.type }, body: file,
        }, "파일을 업로드하지 못했습니다.");
        var data = await result.json();
        if (!data || typeof data.url !== "string" ||
            !data.url.startsWith(base + "/storage/v1/object/public/site-posts/")) throw new Error("파일 저장 응답이 올바르지 않습니다.");
        return { url: data.url };
      },
      signIn: async function (email, password) {
        token = null;
        var result = await request("/auth/v1/token?grant_type=password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email, password: password }),
        }, "로그인하지 못했습니다. 이메일과 비밀번호를 확인해 주세요.");
        await acceptSession(await result.json());
      },
      signOut: async function () {
        try {
          if (token) await request("/auth/v1/logout", { method: "POST" }, "서버 로그아웃에 실패했습니다.");
        } finally {
          token = null;
        }
      },
      submitApplication: async function (data) {
        await request("/rest/v1/rpc/submit_site_application", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            p_kind: data.kind, p_name: data.name, p_phone: data.phone,
            p_category: data.category, p_people: data.people,
            p_preferred_date: data.preferredDate, p_message: data.message,
            p_consent: true,
          }),
        }, "신청을 접수하지 못했습니다. 잠시 후 다시 시도하거나 전화로 문의해 주세요.");
      },
      listApplications: async function (kind, page) {
        var result = await request("/rest/v1/site_applications?select=id,created_at,kind,name,phone,category,people,preferred_date,message,status&kind=eq." + encodeURIComponent(kind) + "&order=created_at.desc,id.desc&limit=51&offset=" + (page * 50), {}, "신청 내역을 불러오지 못했습니다.");
        var rows = await result.json();
        if (!Array.isArray(rows)) throw new Error("신청 내역 응답이 올바르지 않습니다.");
        return rows;
      },
      updateApplication: async function (id, status) {
        var result = await request("/rest/v1/site_applications?id=eq." + encodeURIComponent(id), {
          method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=representation" },
          body: JSON.stringify({ status: status }),
        }, "신청 상태를 변경하지 못했습니다.");
        var rows = await result.json();
        if (!Array.isArray(rows) || rows.length !== 1) throw new Error("변경할 신청을 찾지 못했습니다.");
      },
      deleteApplication: async function (id) {
        var result = await request("/rest/v1/site_applications?id=eq." + encodeURIComponent(id), {
          method: "DELETE", headers: { Prefer: "return=representation" },
        }, "신청을 삭제하지 못했습니다.");
        var rows = await result.json();
        if (!Array.isArray(rows) || rows.length !== 1) throw new Error("삭제할 신청을 찾지 못했습니다.");
      },
    };
  };
})();
