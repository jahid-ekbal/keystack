export interface SdkTemplateParams {
  baseUrl: string;
  appName: string;
  ownerId: string;
  secret: string;
  version: string;
}

export interface SdkSnippet {
  id: string;
  label: string;
  category: "Systems & Desktop" | "Scripting, Web & Mobile";
  extension: string;
  code: string;
}

export const buildSdkSnippets = (params: SdkTemplateParams): SdkSnippet[] => {
  const { baseUrl, appName, ownerId, secret, version } = params;
  const api = `${baseUrl.replace(/\/$/, "")}/api/1.3`;

  return [
    {
      id: "ts-js",
      label: "TypeScript / JavaScript",
      category: "Scripting, Web & Mobile",
      extension: "ts",
      code: `// Works in Node.js, Bun, Electron, and React Native
const API = "${api}";
const CREDS = {
  name: "${appName}",
  ownerid: "${ownerId}",
  secret: "${secret}",
  ver: "${version}",
};

const post = async (endpoint: string, payload: Record<string, unknown>) => {
  const res = await fetch(\`\${API}/\${endpoint}\`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...CREDS, ...payload }),
  });
  return await res.json();
};

const run = async () => {
  const init = await post("init", {});
  if (!init.success) throw new Error(init.message);

  const auth = await post("license", {
    sessionid: init.sessionid,
    key: "KSTK-XXXX-XXXX-XXXX",
    hwid: "DEVICE-HWID-001",
  });
  console.log(auth);
};

run();`,
    },
    {
      id: "python",
      label: "Python",
      category: "Scripting, Web & Mobile",
      extension: "py",
      code: `import requests

API = "${api}"
CREDS = {
    "name": "${appName}",
    "ownerid": "${ownerId}",
    "secret": "${secret}",
    "ver": "${version}",
}

def call(endpoint: str, payload: dict):
    res = requests.post(f"{API}/{endpoint}", json={**CREDS, **payload}, timeout=10)
    return res.json()

init = call("init", {})
if not init.get("success"):
    raise RuntimeError(init.get("message"))

session_id = init["sessionid"]
auth = call("license", {
    "sessionid": session_id,
    "key": "KSTK-XXXX-XXXX-XXXX",
    "hwid": "DEVICE-HWID-001",
})
print(auth)`,
    },
    {
      id: "csharp",
      label: "C# (.NET)",
      category: "Systems & Desktop",
      extension: "cs",
      code: `using System.Net.Http.Json;
using System.Text.Json;

var http = new HttpClient { BaseAddress = new Uri("${api}/") };

var initRes = await http.PostAsJsonAsync("init", new {
    name = "${appName}",
    ownerid = "${ownerId}",
    secret = "${secret}",
    ver = "${version}"
});
var initJson = await initRes.Content.ReadFromJsonAsync<JsonElement>();
var sessionId = initJson.GetProperty("sessionid").GetString();

var licRes = await http.PostAsJsonAsync("license", new {
    name = "${appName}",
    ownerid = "${ownerId}",
    secret = "${secret}",
    sessionid = sessionId,
    key = "KSTK-XXXX-XXXX-XXXX",
    hwid = "DEVICE-HWID-001"
});
Console.WriteLine(await licRes.Content.ReadAsStringAsync());`,
    },
    {
      id: "cpp",
      label: "C++ (cpr)",
      category: "Systems & Desktop",
      extension: "cpp",
      code: `#include <iostream>
#include <cpr/cpr.h>
#include <nlohmann/json.hpp>

using json = nlohmann::json;

int main() {
    const std::string api = "${api}";
    json initBody = {
        {"name", "${appName}"},
        {"ownerid", "${ownerId}"},
        {"secret", "${secret}"},
        {"ver", "${version}"}
    };

    auto initRes = cpr::Post(
        cpr::Url{api + "/init"},
        cpr::Header{{"Content-Type", "application/json"}},
        cpr::Body{initBody.dump()}
    );
    auto initJson = json::parse(initRes.text);
    if (!initJson.value("success", false)) {
        std::cerr << initJson.value("message", "Init failed") << std::endl;
        return 1;
    }

    std::string sessionId = initJson["sessionid"];
    json licBody = initBody;
    licBody["sessionid"] = sessionId;
    licBody["key"] = "KSTK-XXXX-XXXX-XXXX";
    licBody["hwid"] = "DEVICE-HWID-001";

    auto licRes = cpr::Post(
        cpr::Url{api + "/license"},
        cpr::Header{{"Content-Type", "application/json"}},
        cpr::Body{licBody.dump()}
    );
    std::cout << licRes.text << std::endl;
    return 0;
}`,
    },
    {
      id: "rust",
      label: "Rust",
      category: "Systems & Desktop",
      extension: "rs",
      code: `use serde_json::{json, Value};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let client = reqwest::Client::new();
    let api = "${api}";

    let init: Value = client
        .post(format!("{api}/init"))
        .json(&json!({
            "name": "${appName}",
            "ownerid": "${ownerId}",
            "secret": "${secret}",
            "ver": "${version}"
        }))
        .send()
        .await?
        .json()
        .await?;

    let session_id = init["sessionid"].as_str().expect("missing sessionid");
    let res: Value = client
        .post(format!("{api}/license"))
        .json(&json!({
            "name": "${appName}",
            "ownerid": "${ownerId}",
            "secret": "${secret}",
            "sessionid": session_id,
            "key": "KSTK-XXXX-XXXX-XXXX",
            "hwid": "DEVICE-HWID-001"
        }))
        .send()
        .await?
        .json()
        .await?;

    println!("{res}");
    Ok(())
}`,
    },
    {
      id: "go",
      label: "Go",
      category: "Systems & Desktop",
      extension: "go",
      code: `package main

import (
\t"bytes"
\t"encoding/json"
\t"fmt"
\t"net/http"
)

func call(endpoint string, payload map[string]any) (map[string]any, error) {
\tbody, _ := json.Marshal(payload)
\tresp, err := http.Post("${api}/"+endpoint, "application/json", bytes.NewReader(body))
\tif err != nil {
\t\treturn nil, err
\t}
\tdefer resp.Body.Close()
\tvar out map[string]any
\treturn out, json.NewDecoder(resp.Body).Decode(&out)
}

func main() {
\tinit, err := call("init", map[string]any{
\t\t"name": "${appName}", "ownerid": "${ownerId}", "secret": "${secret}", "ver": "${version}",
\t})
\tif err != nil || init["success"] != true {
\t\tpanic("init failed")
\t}
\tauth, _ := call("license", map[string]any{
\t\t"name": "${appName}", "ownerid": "${ownerId}", "secret": "${secret}",
\t\t"sessionid": init["sessionid"], "key": "KSTK-XXXX-XXXX-XXXX", "hwid": "DEVICE-HWID-001",
\t})
\tfmt.Println(auth)
}`,
    },
    {
      id: "java",
      label: "Java / Kotlin",
      category: "Systems & Desktop",
      extension: "java",
      code: `import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class KeyStackClient {
    private static final String API = "${api}";

    public static void main(String[] args) throws Exception {
        HttpClient client = HttpClient.newHttpClient();
        String initBody = """
            {"name":"${appName}","ownerid":"${ownerId}","secret":"${secret}","ver":"${version}"}
            """;

        HttpRequest req = HttpRequest.newBuilder()
            .uri(URI.create(API + "/init"))
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(initBody))
            .build();

        HttpResponse<String> res = client.send(req, HttpResponse.BodyHandlers.ofString());
        System.out.println(res.body());
    }
}`,
    },
    {
      id: "php",
      label: "PHP",
      category: "Scripting, Web & Mobile",
      extension: "php",
      code: `<?php
$api = "${api}";
$creds = [
    "name" => "${appName}",
    "ownerid" => "${ownerId}",
    "secret" => "${secret}",
    "ver" => "${version}",
];

function keystack_post(string $url, array $data): array {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => ["Content-Type: application/json"],
        CURLOPT_POSTFIELDS => json_encode($data),
    ]);
    $raw = curl_exec($ch);
    curl_close($ch);
    return json_decode($raw ?: "{}", true);
}

$init = keystack_post("$api/init", $creds);
$auth = keystack_post("$api/license", array_merge($creds, [
    "sessionid" => $init["sessionid"] ?? "",
    "key" => "KSTK-XXXX-XXXX-XXXX",
    "hwid" => "DEVICE-HWID-001",
]));
print_r($auth);`,
    },
    {
      id: "lua",
      label: "Lua",
      category: "Scripting, Web & Mobile",
      extension: "lua",
      code: `local http = require("socket.http")
local ltn12 = require("ltn12")
local json = require("dkjson")

local API = "${api}"
local function post(endpoint, body)
  local encoded = json.encode(body)
  local resp = {}
  http.request{
    url = API .. "/" .. endpoint,
    method = "POST",
    headers = {
      ["Content-Type"] = "application/json",
      ["Content-Length"] = #encoded,
    },
    source = ltn12.source.string(encoded),
    sink = ltn12.sink.table(resp),
  }
  return json.decode(table.concat(resp))
end

local init = post("init", {
  name = "${appName}",
  ownerid = "${ownerId}",
  secret = "${secret}",
  ver = "${version}",
})

local auth = post("license", {
  name = "${appName}",
  ownerid = "${ownerId}",
  secret = "${secret}",
  sessionid = init.sessionid,
  key = "KSTK-XXXX-XXXX-XXXX",
  hwid = "DEVICE-HWID-001",
})
print(json.encode(auth, { indent = true }))`,
    },
  ];
};
