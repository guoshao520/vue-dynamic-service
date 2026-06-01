let https = require("https");

function format(body) {
  try {
    let data = JSON.parse(body);
    return data?.responseData?.translatedText;
  } catch (err) {
    console.error("JSON parse error:", err);
    return null;
  }
}

exports.translate = function (query) {
  return new Promise((resolve, reject) => {
    try {
      query = encodeURI(query);
      // 用于请求的选项
      let options = {
        host: "api.mymemory.translated.net",
        port: "443",
        path:
          "/get?q=" +
          query +
          "&langpair=zh-CN|en",
      };
      // 处理响应的回调函数
      let callback = function (response) {
        let body = "";
        // 不断更新数据
        response.on("data", function (data) {
          body += data;
        });
        response.on("end", function () {
          // 数据接收完成
          resolve(format(body));
        });
      };
      // 向服务端发送请求
      let req = https.request(options, callback);
      req.on("error", function (err) {
        reject(err);
      });
      req.end();
    } catch (err) {
      reject(err);
    }
  });
}
