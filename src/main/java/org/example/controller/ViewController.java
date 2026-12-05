package org.example.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.StringJoiner;

@Controller
public class ViewController {

    private static String redirectWithQuery(String targetPath, HttpServletRequest request) {
        if (request == null) {
            return "redirect:" + targetPath;
        }
        String query = request.getQueryString();
        if (query != null && !query.isBlank()) {
            String sanitized = query.replace("\r", "").replace("\n", "");
            return "redirect:" + targetPath + "?" + sanitized;
        }
        Map<String, String[]> params = request.getParameterMap();
        if (params != null && !params.isEmpty()) {
            StringJoiner joiner = new StringJoiner("&");
            for (Map.Entry<String, String[]> entry : params.entrySet()) {
                String key = URLEncoder.encode(entry.getKey(), StandardCharsets.UTF_8);
                String[] vals = entry.getValue();
                if (vals == null || vals.length == 0) {
                    joiner.add(key);
                } else {
                    for (String val : vals) {
                        joiner.add(key + "=" + URLEncoder.encode(val == null ? "" : val, StandardCharsets.UTF_8));
                    }
                }
            }
            String rebuilt = joiner.toString();
            if (!rebuilt.isBlank()) {
                return "redirect:" + targetPath + "?" + rebuilt;
            }
        }
        return "redirect:" + targetPath;
    }

    @GetMapping("/")
    public String root(HttpServletRequest request) {
        return redirectWithQuery("/app/home", request);
    }

    @GetMapping("/app/home")
    public String homePage(HttpServletRequest request) {
        return redirectWithQuery("/ui/src/pages/home.html", request);
    }

    @GetMapping("/app/auth")
    public String authPage(HttpServletRequest request) {
        return redirectWithQuery("/ui/src/pages/auth.html", request);
    }

    @GetMapping("/app/minigame")
    public String miniGamePage(HttpServletRequest request) {
        return redirectWithQuery("/ui/src/pages/minigame.html", request);
    }

    @GetMapping("/app/quiz")
    public String quizPage(HttpServletRequest request) {
        return redirectWithQuery("/ui/src/pages/quiz.html", request);
    }

    @GetMapping("/app/memory")
    public String memoryPage(HttpServletRequest request) {
        return redirectWithQuery("/ui/src/pages/memory.html", request);
    }

    @GetMapping("/app/speed-math")
    public String speedMathPage(HttpServletRequest request) {
        return redirectWithQuery("/ui/src/pages/speed-math.html", request);
    }

    @GetMapping("/app/code-puzzle")
    public String codePuzzlePage(HttpServletRequest request) {
        return redirectWithQuery("/ui/src/pages/code-puzzle.html", request);
    }

    @GetMapping("/app/volcard")
    public String volcardPage(HttpServletRequest request) {
        return redirectWithQuery("/ui/src/pages/volcard.html", request);
    }

    @GetMapping("/app/account")
    public String accountPage(HttpServletRequest request) {
        return redirectWithQuery("/ui/src/pages/account.html", request);
    }

    @GetMapping("/app/typography")
    public String typographyPage(HttpServletRequest request) {
        return redirectWithQuery("/ui/src/pages/typography-specimen.html", request);
    }

    @GetMapping("/robots.txt")
    public String robotsTxt() {
        return "forward:/ui/robots.txt";
    }

    @GetMapping("/sitemap.xml")
    public String sitemapXml() {
        return "forward:/ui/sitemap.xml";
    }

    @GetMapping("/404.html")
    public String notFoundHtml() {
        return "forward:/ui/404.html";
    }
}
