"""Run with Playwright, CHROME_PATH, and a local DUO_URL."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = os.environ.get("DUO_URL", "http://127.0.0.1:8741/duo/")


def check_controls(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height},
                            has_touch=True, is_mobile=True, device_scale_factor=2)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("""window.drawnDogs=new Set();window.runFrames=[new Set(),new Set()];
      const original=CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage=function(img,x,y,...rest){
        const result=original.call(this,img,x,y,...rest);
        if(document.querySelector('#dash:not(:disabled)') && img.src?.includes('/motion.webp')
           && (y===0 || y===256)){
          window.drawnDogs.add(y);
          if(x===256 || x===512)window.runFrames[y/256].add(x);
        }
        return result;
      };""")
    page.add_init_script("""localStorage.setItem('arcade.duo.relics.v1','[0,0,99]');localStorage.setItem('arcade.duo.roster.v1','2');""")
    page.goto(URL)
    page.locator("#album").click()
    page.get_by_label("플레이 캐릭터").select_option("2")
    kit = page.get_by_label("시작 기념품")
    assert kit.locator("option").count() == 2
    kit.select_option("0")
    page.get_by_text("닫기", exact=True).click()
    page.locator("#start").tap()
    page.wait_for_function("!document.querySelector('#dash').disabled")
    page.wait_for_function("window.drawnDogs.size === 2")
    session = page.context.new_cdp_session(page)

    def touch(kind, points):
        session.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})

    pad = page.locator("#pad").bounding_box()
    finger = {"x": pad["x"] + 25, "y": pad["y"] + 25, "id": 1}
    touch("touchStart", [finger])
    finger["x"] += 20
    touch("touchMove", [finger])
    assert page.locator("#stick").is_visible()
    page.wait_for_function("window.runFrames.every(frames => frames.size===2)")
    field = page.locator("canvas").bounding_box()
    target = {"x": field["x"] + field["width"]*.76, "y":field["y"] + field["height"]*.35, "id":2}
    touch("touchStart", [finger,target])
    touch("touchEnd", [])
    page.wait_for_function("document.querySelector('#dash').textContent.includes('부르기')")
    dash = page.locator("#dash").bounding_box()
    touch("touchStart", [{"x": dash["x"] + 24, "y": dash["y"] + 24, "id": 2}])
    touch("touchEnd", [])
    page.wait_for_function("document.querySelector('#dash').disabled")
    page.locator("#pause").tap()
    assert page.locator("#panel p").inner_text() == "매듭 리본"
    music = page.get_by_role("button", name="♫ 배경음악 켜짐")
    music.tap()
    assert page.get_by_role("button", name="♫ 배경음악 꺼짐").get_attribute("aria-pressed") == "false"
    assert page.evaluate("localStorage.getItem('arcade.duo.music')") == "off"
    page.get_by_text("계속하기").tap()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    page.close()


def check_road(browser):
    page = browser.new_page(viewport={"width": 320, "height": 568}, is_mobile=True)
    page.goto(URL)
    assert not page.locator("#album").is_visible()
    page.evaluate("localStorage.setItem('arcade.duo.kills.v1.fixture','19')")
    page.reload()
    assert not page.locator("#album").is_visible()
    page.evaluate("localStorage.setItem('arcade.duo.kills.v1.fixture','20')")
    page.reload()
    page.locator("#album").click()
    assert not page.locator("#traitGroup").is_visible()
    page.locator("#buy").click()
    assert page.locator("#balance").inner_text() == "사용 가능 0처치"
    assert page.locator("#buy").is_disabled()
    page.reload()
    page.locator("#album").click()
    assert page.locator("#steps .owned").count() == 1
    assert page.locator("#buy").inner_text() == "45처치로 강화"
    page.close()


def check_reset(browser):
    context = browser.new_context()
    page = context.new_page()
    page.goto(URL)
    page.evaluate("""()=>{
      for(const name of ['ascent','roster','stamps','road','trait','retrieverPractice','kills.v1.a','kills.v1.b']){
        localStorage.setItem('arcade.duo.'+name+(name.startsWith('kills')?'':'.v1'),'2');
      }
      localStorage.setItem('arcade.duo.relics.v1','[1]');
      localStorage.setItem('arcade.duo.music','off');localStorage.setItem('arcade.other.score','8');
    }""")
    page.reload()
    other = context.new_page()
    other.goto(URL)
    page.locator('#album').click()
    assert not page.locator('#resetSave').is_visible()
    page.locator('#manageSave').click()
    assert not page.locator('#resetSave').is_visible()
    page.locator('#saveManager summary').click()
    page.once('dialog', lambda d: d.dismiss())
    page.locator('#resetSave').click()
    assert page.locator('#book').is_visible()
    assert page.evaluate("localStorage.getItem('arcade.duo.roster.v1')") == '2'
    page.once('dialog', lambda d: d.accept())
    with page.expect_navigation():
        page.locator('#resetSave').click()
    other.locator('#album').wait_for(state='hidden')
    assert not page.locator('#album').is_visible()
    assert page.evaluate("Object.keys(localStorage).sort()") == [
        'arcade.duo.music','arcade.duo.reset.v1','arcade.other.score']
    assert page.evaluate("localStorage.getItem('arcade.other.score')") == '8'
    context.close()


def check_expedition(browser):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page.add_init_script("""let seed=31;
        Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
        window.requestAnimationFrame=callback=>{window.tick=callback;return 1;};
    """)
    page.goto(URL)
    previous_stamps = 0
    for role in range(3):
        picker = page.get_by_label("플레이 캐릭터")
        if role == 0:
            assert picker.count() == 0 and not page.locator("#album").is_visible()
        else:
            page.locator("#album").click()
            assert picker.locator("option").count() == role+1
            picker.select_option(str(role))
            page.get_by_text("닫기", exact=True).click()
        assert page.locator("#mode,select[aria-label='밤길 도전 단계']").count() == 0
        page.locator("#start").click()
        result = page.evaluate(Path(__file__).with_name("run.js").read_text())
        actual_kills = page.evaluate("""Object.keys(localStorage).filter(k=>k.startsWith('arcade.duo.kills.v1.')).reduce((n,k)=>n+Number(localStorage[k]),0)""")
        assert actual_kills >= 67*(role+1)
        assert result["forks"] == 2
        assert result["boss"] == ("리트리버" if role == 1 else "오구")
        stamps = int(page.evaluate("localStorage.getItem('arcade.duo.stamps.v1')"))
        assert previous_stamps + 5 <= stamps <= previous_stamps + 5 + result["losses"]*3
        previous_stamps = stamps
        print("Attempts:", result["losses"]+1)
        print(f"PASS role {role}, boss {result['boss']}, ending and reload in {result['seconds']:.0f}s")
        page.reload()
    page.locator("#album").click()
    page.get_by_label("다음 산책 특성").select_option("1")
    page.reload()
    page.locator("#album").click()
    assert page.get_by_label("다음 산책 특성").input_value() == "1"
    assert page.locator("#entries li").count() == page.evaluate("JSON.parse(localStorage.getItem('arcade.duo.relics.v1')).length")
    page.close()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROME_PATH"))
    page = browser.new_page()
    page.goto(URL + "tests/")
    page.wait_for_selector("body[data-result]")
    print(page.locator("#results").inner_text())
    assert page.locator("body").get_attribute("data-result") == "passed"
    for width, height in [(390, 844), (844, 390)]:
        check_controls(browser, width, height)
        print(f"PASS {width} × {height} simultaneous touch controls")
    check_reset(browser)
    check_road(browser)
    check_expedition(browser)
    browser.close()
