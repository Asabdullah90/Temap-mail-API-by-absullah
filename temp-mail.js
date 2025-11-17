export default {
  async fetch(request) {
    const url = new URL(request.url);
    const action = url.searchParams.get("action");
    const address = url.searchParams.get("email");

    const headers = {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers });
    }

    // ACTION REQUIRED
    if (!action) {
      return new Response(
        JSON.stringify({
          status: "error",
          message: "Missing action parameter",
          actions: ["?action=new", "?action=inbox&email=EMAIL_HERE"],
          author: "Made by Abdullah",
        }, null, 2),
        { status: 400, headers }
      );
    }

    // -------------------------
    // CREATE NEW TEMP EMAIL
    // -------------------------
    if (action === "new") {
      const domainData = await fetch("https://api.mail.tm/domains").then(r => r.json());
      const domain = domainData["hydra:member"][0]?.domain || "example.com";

      const randomName = Math.random().toString(36).substring(2, 10);
      const email = `${randomName}@${domain}`;
      const password = Math.random().toString(36).slice(2, 15);

      // Register email
      await fetch("https://api.mail.tm/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: email, password })
      });

      return new Response(
        JSON.stringify({
          status: "success",
          email: email,
          password: password,
          domain: domain,
          message: "Temporary Email Created",
          author: "Made by Abdullah",
        }, null, 2),
        { headers }
      );
    }

    // --------------------------------
    // CHECK INBOX OF TEMP EMAIL
    // --------------------------------
    if (action === "inbox") {
      if (!address) {
        return new Response(
          JSON.stringify({
            status: "error",
            message: "Email parameter is required",
            example: "?action=inbox&email=EMAIL_HERE",
            author: "Made by Abdullah",
          }),
          { status: 400, headers }
        );
      }

      // GET ACCOUNT TOKEN FIRST
      const tokenRes = await fetch("https://api.mail.tm/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: address,
          password: "password-not-needed-if-already-created"
        })
      });

      const tokenJson = await tokenRes.json();
      const token = tokenJson.token;

      if (!token) {
        return new Response(
          JSON.stringify({
            status: "error",
            message: "Unable to access this inbox",
            reason: tokenJson,
            author: "Made by Abdullah"
          }, null, 2),
          { headers }
        );
      }

      // GET INBOX MESSAGES
      const inbox = await fetch("https://api.mail.tm/messages", {
        headers: { Authorization: `Bearer ${token}` }
      }).then(r => r.json());

      return new Response(
        JSON.stringify({
          status: "success",
          inbox: inbox["hydra:member"] || [],
          email: address,
          author: "Made by Abdullah"
        }, null, 2),
        { headers }
      );
    }

    // UNKNOWN ACTION
    return new Response(
      JSON.stringify({
        status: "error",
        message: "Unknown action",
        author: "Made by Abdullah"
      }),
      { headers }
    );
  }
};
