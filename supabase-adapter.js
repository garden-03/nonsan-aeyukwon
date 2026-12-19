(function () {
  var base = "https://mgbustnqyiauodfinjbp.supabase.co";
  var key = "sb_publishable_dCqE_1llseFja1Wyo22MYg_xB3-0ICK";

  window.createSupabaseAdapter = function () {
    var token = null;
    var tokenRole = null; // "member" | "admin" | null
    var isAdminSession = false;
    var inviteToken = null;
    var listeners = {};
    var verifierKey = "nonsan-github-pkce";
    var intentKey = "nonsan-auth-intent";
    var signupIntentKey = "nonsan-signup-intent";

    async function request(path, options, message) {
      options = options || {};
      var headers = { apikey: key };
      if (token) headers.Authorization = "Bearer " + token;
      Object.assign(headers, options.headers || {});
      var result = await fetch(base + path, Object.assign({}, options, { headers: headers }));
      if (!result.ok) {
        var error = new Error(message || "서버 요청에 실패했습니다.");
        error.status = result.status;
        throw error;
      }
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

    async function fetchIsAdmin() {
      var result = await request("/rest/v1/rpc/is_site_admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }, "관리자 권한을 확인하지 못했습니다.");
      return (await result.json()) === true;
    }

    async function acceptSession(session) {
      if (!session || typeof session.access_token !== "string" || !session.access_token) throw new Error("로그인 응답이 올바르지 않습니다.");
      token = session.access_token;
      tokenRole = null;
      isAdminSession = false;
      try {
        if (await fetchIsAdmin() !== true) throw new Error("관리자 권한이 없습니다.");
      } catch (error) {
        token = null;
        tokenRole = null;
        isAdminSession = false;
        throw error;
      }
      tokenRole = "admin";
      isAdminSession = true;
    }

    function jwtPayload(jwt) {
      try {
        var parts = String(jwt || "").split(".");
        if (parts.length !== 3) return null;
        var data = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        while (data.length % 4) data += "=";
        var json = decodeURIComponent(atob(data).split("").map(function (c) {
          return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(""));
        return JSON.parse(json);
      } catch (error) {
        return null;
      }
    }

    async function getCurrentUserId() {
      if (!token) return null;
      var payload = jwtPayload(token);
      if (payload && typeof payload.sub === "string" && payload.sub) return payload.sub;
      try {
        var result = await request("/auth/v1/user", {}, "회원 정보를 확인하지 못했습니다.");
        var user = await result.json();
        return user && typeof user.id === "string" ? user.id : null;
      } catch (error) {
        return null;
      }
    }

    async function acceptMemberSession(session) {
      if (!session || typeof session.access_token !== "string" || !session.access_token) throw new Error("로그인 응답이 올바르지 않습니다.");
      token = session.access_token;
      tokenRole = "member";
      isAdminSession = false;
      try {
        isAdminSession = (await fetchIsAdmin()) === true;
      } catch (error) {
        // 관리자 여부는 안내용일 뿐이므로 회원 로그인 자체는 유지합니다. (절대 관리자로 승격하지 않음)
        isAdminSession = false;
      }
      var userId = await getCurrentUserId();
      return { isAdmin: isAdminSession, userId: userId };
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

    function readAuthIntent() {
      try {
        var value = window.sessionStorage.getItem(intentKey);
        return value === "member" || value === "admin" ? value : null;
      } catch (error) {
        return null;
      }
    }

    function clearSignupIntent() {
      try { window.localStorage.removeItem(signupIntentKey); } catch (error) {}
    }

    function consumeSignupIntent() {
      try {
        var value = window.localStorage.getItem(signupIntentKey);
        window.localStorage.removeItem(signupIntentKey);
        return value === "member" ? "member" : null;
      } catch (error) {
        return null;
      }
    }

    async function startSocialSignIn(provider, intent) {
        var bytes = new Uint8Array(32);
        window.crypto.getRandomValues(bytes);
        var verifier = btoa(String.fromCharCode.apply(null, bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        var hash = new Uint8Array(await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
        var challenge = btoa(String.fromCharCode.apply(null, hash)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        window.sessionStorage.setItem(verifierKey, verifier);
        window.sessionStorage.setItem(intentKey, intent === "member" ? "member" : "admin");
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
        tokenRole = null;
        isAdminSession = false;
        var verifier = null;
        var intent = "admin";
        try {
          verifier = window.sessionStorage.getItem(verifierKey);
          var storedIntent = window.sessionStorage.getItem(intentKey);
          intent = storedIntent === "member" ? "member" : "admin";
          window.sessionStorage.removeItem(verifierKey);
          window.sessionStorage.removeItem(intentKey);
        } catch (error) {
          verifier = null;
          intent = "admin";
        }
        if (!verifier || typeof code !== "string" || !code) throw new Error("로그인을 다시 시작해 주세요.");
        var result = await request("/auth/v1/token?grant_type=pkce", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
        }, "소셜 로그인에 실패했습니다. 다시 시도해 주세요.");
        var session = await result.json();
        if (intent === "member") {
          var member = await acceptMemberSession(session);
          return { intent: "member", isAdmin: member.isAdmin, userId: member.userId };
        }
        await acceptSession(session);
        return { intent: "admin", isAdmin: true, userId: await getCurrentUserId() };
    }

    async function fetchMetadataNickname() {
      try {
        var result = await request("/auth/v1/user", {}, "회원 정보를 확인하지 못했습니다.");
        var user = await result.json();
        var value = user && user.user_metadata ? user.user_metadata.nickname : null;
        if (typeof value !== "string") return "";
        value = value.trim();
        return value.length >= 1 && value.length <= 30 ? value : "";
      } catch (error) {
        return "";
      }
    }

    async function upsertProfile(uid, nickname) {
      var result = await request("/rest/v1/member_profiles?on_conflict=user_id&select=user_id,nickname,updated_at", {
        method: "POST",
        headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify({ user_id: uid, nickname: nickname }),
      }, "닉네임을 저장하지 못했습니다.");
      var rows = await result.json();
      return Array.isArray(rows) && rows[0] ? rows[0] : null;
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
      isMemberSignedIn: function () { return !!token && tokenRole === "member"; },
      isAdminSignedIn: function () { return !!token && tokenRole === "admin" && isAdminSession; },
      getAuthState: function () { return { signedIn: !!token, role: tokenRole, isAdmin: tokenRole === "admin" ? isAdminSession : false }; },
      getCurrentUserId: getCurrentUserId,
      getAuthIntent: readAuthIntent,
      clearAuthIntent: function () { try { window.sessionStorage.removeItem(intentKey); } catch (error) {} },
      consumeSignupIntent: consumeSignupIntent,
      startGitHubSignIn: function (intent) { return startSocialSignIn("github", intent); },
      startGoogleSignIn: function (intent) { return startSocialSignIn("google", intent); },
      startKakaoSignIn: function (intent) { return startSocialSignIn("kakao", intent); },
      startMemberGitHubSignIn: function () { return startSocialSignIn("github", "member"); },
      startMemberGoogleSignIn: function () { return startSocialSignIn("google", "member"); },
      startMemberKakaoSignIn: function () { return startSocialSignIn("kakao", "member"); },
      finishSocialSignIn: finishSocialSignIn,
      finishGitHubSignIn: finishSocialSignIn,
      cancelGitHubSignIn: function () {
        try {
          window.sessionStorage.removeItem(verifierKey);
          window.sessionStorage.removeItem(intentKey);
        } catch (error) {}
      },
      // 일반 회원 인증 (관리자 권한 확인으로 튕기지 않음)
      signInMember: async function (email, password) {
        token = null;
        tokenRole = null;
        isAdminSession = false;
        var result = await request("/auth/v1/token?grant_type=password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email, password: password }),
        }, "로그인하지 못했습니다. 이메일과 비밀번호를 확인해 주세요.");
        return acceptMemberSession(await result.json());
      },
      signUpMember: async function (email, password, nickname) {
        var value = String(nickname == null ? "" : nickname).trim();
        if (value.length < 1 || value.length > 30) throw new Error("닉네임은 1자 이상 30자 이하로 입력해 주세요.");
        var result = await request("/auth/v1/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // 관리자 가입 신청 트리거가 절대 반응하지 않도록 admin_request는 항상 false입니다.
          body: JSON.stringify({ email: email, password: password, data: { nickname: value, admin_request: false } }),
        }, "회원가입을 하지 못했습니다. 입력 정보와 연결 상태를 확인해 주세요.");
        var data = null;
        try { data = await result.json(); } catch (error) { data = null; }
        if (data && typeof data.access_token === "string" && data.access_token) {
          clearSignupIntent();
          var member = await acceptMemberSession(data);
          try {
            var uid = await getCurrentUserId();
            if (uid) await upsertProfile(uid, value);
          } catch (error) {}
          return { signedIn: true, needsEmailConfirmation: false, isAdmin: member.isAdmin, userId: member.userId, nickname: value };
        }
        try { window.localStorage.setItem(signupIntentKey, "member"); } catch (error) {}
        return { signedIn: false, needsEmailConfirmation: true, isAdmin: false, userId: null, nickname: value };
      },
      getMyProfile: async function () {
        var uid = await getCurrentUserId();
        if (!uid) throw new Error("로그인이 필요합니다.");
        var result = await request("/rest/v1/member_profiles?select=user_id,nickname,updated_at&user_id=eq." + encodeURIComponent(uid) + "&limit=1", {}, "닉네임 정보를 불러오지 못했습니다.");
        var rows = await result.json();
        if (Array.isArray(rows) && rows[0]) return rows[0];
        // 이메일 인증 전에 가입한 경우: 가입 시 메타데이터에 저장된 닉네임으로 프로필을 생성합니다.
        var nickname = await fetchMetadataNickname();
        if (!nickname) return null;
        try {
          var saved = await upsertProfile(uid, nickname);
          if (saved) return saved;
        } catch (error) {}
        return { user_id: uid, nickname: nickname, updated_at: null };
      },
      updateMyNickname: async function (nickname) {
        var uid = await getCurrentUserId();
        if (!uid) throw new Error("로그인이 필요합니다.");
        var value = String(nickname == null ? "" : nickname).trim();
        if (value.length < 1 || value.length > 30) throw new Error("닉네임은 1자 이상 30자 이하로 입력해 주세요.");
        var saved = await upsertProfile(uid, value);
        if (!saved) throw new Error("닉네임을 저장하지 못했습니다.");
        return saved;
      },
      listMyPosts: async function () {
        var uid = await getCurrentUserId();
        if (!uid) throw new Error("로그인이 필요합니다.");
        var result = await request("/rest/v1/site_posts?select=id,collection,b,t,w,d,c,ts&collection=eq.community&user_id=eq." + encodeURIComponent(uid) + "&order=ts.desc&limit=50", {}, "내 글을 불러오지 못했습니다.");
        var rows = await result.json();
        if (!Array.isArray(rows)) throw new Error("내 글 응답이 올바르지 않습니다.");
        return rows;
      },
      listMyApplications: async function () {
        var uid = await getCurrentUserId();
        if (!uid) throw new Error("로그인이 필요합니다.");
        // RLS가 본인(user_id = auth.uid()) 행만 반환하며, 클라이언트에서도 user_id 필터를 한 번 더 적용합니다.
        var result = await request("/rest/v1/site_applications?select=id,created_at,kind,name,phone,category,people,preferred_date,message,status&user_id=eq." + encodeURIComponent(uid) + "&order=created_at.desc,id.desc&limit=50", {}, "신청 내역을 불러오지 못했습니다.");
        var rows = await result.json();
        if (!Array.isArray(rows)) throw new Error("신청 내역 응답이 올바르지 않습니다.");
        return rows;
      },
      deleteMyPost: async function (id) {
        var uid = await getCurrentUserId();
        if (!uid) throw new Error("로그인이 필요합니다.");
        if (typeof id !== "string" || !/^p[0-9]{13}$/.test(id)) throw new Error("삭제할 글을 찾지 못했습니다.");
        var result = await request("/rest/v1/site_posts?collection=eq.community&id=eq." + encodeURIComponent(id) + "&user_id=eq." + encodeURIComponent(uid), {
          method: "DELETE", headers: { Prefer: "return=representation" },
        }, "글을 삭제하지 못했습니다.");
        var rows = await result.json();
        if (!Array.isArray(rows) || rows.length !== 1) throw new Error("삭제할 글을 찾지 못했거나 권한이 없습니다.");
        try { if (listeners.community) await refresh("community"); } catch (error) {}
      },
      // 관리자 인증 (기존 보안 규칙 그대로: is_site_admin() 확인을 통과해야 함)
      signUpAdmin: async function (email, password) {
        clearSignupIntent();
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
        tokenRole = null;
        isAdminSession = false;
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
          tokenRole = null;
          isAdminSession = false;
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
