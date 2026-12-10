package org.example.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class ViewController {

    @GetMapping("/")
    public String root() {
        return "forward:/ui/src/pages/home.html";
    }

    @GetMapping("/app/home")
    public String homePage() {
        return "forward:/ui/src/pages/home.html";
    }

    @GetMapping("/app/auth")
    public String authPage() {
        return "forward:/ui/src/pages/auth.html";
    }

    @GetMapping("/app/minigame")
    public String miniGamePage() {
        return "forward:/ui/src/pages/minigame.html";
    }

    @GetMapping("/app/quiz")
    public String quizPage() {
        return "forward:/ui/src/pages/quiz.html";
    }

    @GetMapping("/app/memory")
    public String memoryPage() {
        return "forward:/ui/src/pages/memory.html";
    }

    @GetMapping("/app/speed-math")
    public String speedMathPage() {
        return "forward:/ui/src/pages/speed-math.html";
    }

    @GetMapping("/app/code-puzzle")
    public String codePuzzlePage() {
        return "forward:/ui/src/pages/code-puzzle.html";
    }

    @GetMapping("/app/volcard")
    public String volcardPage() {
        return "forward:/ui/src/pages/volcard.html";
    }

    @GetMapping("/app/account")
    public String accountPage() {
        return "forward:/ui/src/pages/account.html";
    }

    @GetMapping("/app/typography")
    public String typographyPage() {
        return "forward:/ui/src/pages/typography-specimen.html";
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
