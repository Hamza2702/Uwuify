(function () {
  "use strict";

  // DEADLOCK Chat uwufier - by Bammy
  // Clientside

  var FACES = [">.<", "><", ":3", "UwU", "OwO", ">w<", "^w^", "x3", "owo", "uwu", ";w;", "^-^", "=w=", "~",
    ":>", "<3", ">:3", ":3c", "X3", ">:3c", "._.", "QwQ", "TwT", "T_T", "OvO", "UvU", "UnU"];
  // fixes issues with faces broken cus of </>
  var FACES_WITHOUT_BRACKETS = FACES.filter(function (face) { return !/[<>]/.test(face); });
  var ACTIONS = ["*boops your nose*", "*nuzzles*", "*blushes*", "*wags taiw*", "*giggwes*", "*huggies*",
    "*boops your snoot*", "*pounces on you*", "*cuddles you*", "*wraps tail around you*", "*wiggles excitedly*",
    "*rolls around*", "*does a lil dance*", "*happy stim*", "*licks your face*", "*hides in your hoodie*",
    "*gives you headpats*", "*noms your arm*", "*tackles you with huggies*", "*does a tiny nya*",
    "*giggles uncontrollably*", "*vibrates cutely*", "*sparkles aggressively*", "*commits silly activities*",
    "*explodes into floof*", "*becomes incomprehensible*"];
  var WORD_SWAPS = { small: "smol", cute: "kawaii~", fluff: "floof", stupid: "baka", what: "nani",
    meow: "nya~", hello: "hewwo", bye: "bai", sorry: "sowwy", little: "widdwe" };
  var MORE_WORD_SWAPS = {
    you: "u", your: "ur", the: "da", this: "dis", that: "dat", there: "dere", "they're": "dey", their: "dere",
    have: "haf", very: "vewy", really: "weawwy", love: "wuv", friend: "fwiend", friends: "fwiends",
    please: "pwease", thanks: "fankies", thank: "fank", good: "goodie", bad: "b-bad", yes: "yesh", no: "nwo",
    okay: "okie", stop: "stawp", help: "hewlp", kill: "k-will", dead: "ded", damage: "damag", enemy: "enemi",
    enemies: "enemies", attack: "attacc", defend: "defwend", team: "tewm", teammate: "tewmate",
    ultimate: "uwultimate", ability: "abiwity", gaming: "gayming", cool: "kewl", awesome: "awesomesauce",
    weird: "wewd", brain: "bwain", sleep: "eepy", tired: "tireddy", hungry: "hungwy", run: "wun",
    running: "wunning", now: "nyow", later: "watw", maybe: "maybee~", wait: "wadeee"
  };
  Object.keys(MORE_WORD_SWAPS).forEach(function (word) { WORD_SWAPS[word] = MORE_WORD_SWAPS[word]; });
  var STUTTER_CHANCE = 0.08, ACTION_CHANCE = 0.03, FACE_AFTER_PUNCTUATION_CHANCE = 0.15, END_FACE_CHANCE = 0.6;
  var SHORT_MESSAGE_WORDS = 3;
  var EXCLAMATION_TAIL = "!11!111!1!!11!1!111!";

  // main on/off uses c_minpitch, also unused (default 0 = on)
  var ENABLED_STORE = { panelId: "UwuStore_Enabled", convar: "c_minpitch", max: 90, snap: 45 };
  var FACES_STORE = { panelId: "UwuStore_Faces", convar: "c_maxpitch", max: 90, snap: 45 };
  // send setting uses c_maxyaw, another camera convar nothing uses (default 135 = off)
  var SEND_STORE = { panelId: "UwuStore_Send", convar: "c_maxyaw", max: 90, snap: 45 };
  var ATTRIBUTE_OUTPUT = "uwu_out", ATTRIBUTE_ORIGINAL = "uwu_src", ATTRIBUTE_COUNT = "uwu_count";
  var MAX_UWUFIES_PER_LABEL = 3;
  var ENABLED_ROW_ID = "UwuSettings_Enabled";
  var FACES_ROW_ID = "UwuSettings_Faces";
  var SEND_ROW_ID = "UwuSettings_Send";
  // remember what player sent so the msg doesnt get uwufied twice when it comes back
  var ATTRIBUTE_SENT = "uwu_sent", MAX_REMEMBERED_SENT = 10;
  var MAX_MESSAGE_LENGTH = 1024; // same as maxchars on the chat input

  // =========== TEXT ===========
  // lowercase faces 
  var LOWERCASE_FACES = FACES.map(function (face) { return face.toLowerCase(); });
  function isFace(token) {
    token = token.replace(/^[!?,]+|[!?,.]+$/g, "");
    if (!token) return false;
    return LOWERCASE_FACES.indexOf(token.toLowerCase()) !== -1
      || /^[:;=8][-'^o]?[)(\][}{DPpOo3|\/\\*$@]+$/.test(token) // :) ;D :P =3 :-( :/
      || /^[)(\][DPp][-'^]?[:;=8]$/.test(token)                   // (: D:
      || /^<\/?3+$/.test(token)                                   // <3 </3
      || /^[xX][DdPp3]+$/.test(token)                             // xD XD x3
      || /^([\^TUuOo;=~xX-])[_.wWvV]?\1$/.test(token)              // uwu owo ^^ ^_^ T_T -_- ;w;
      || /^>[_.wW-]?<$/.test(token)                               // >.< >< >w<
      || /[\uD83C-\uD83E][\uDC00-\uDFFF]|[\u2600-\u27BF]/.test(token);
  }
  function containsFace(text) { return text.split(/\s+/).some(isFace); }

  function makeRandom(text) {
    // seeded from msg so that the same msg always gives the same result
    var seed = 7;
    for (var index = 0; index < text.length; index++) seed = (Math.imul(seed, 31) + text.charCodeAt(index)) | 0;
    return function () {
      seed = (Math.imul(seed, 1103515245) + 12345) | 0;
      return (seed >>> 0) / 4294967296;
    };
  }
  // pick from random num
  function pickFrom(list, random) { return list[(random() * list.length) | 0]; }

  // gives swap the case of the word it replaces
  function matchCase(swap, word) {
    if (word.length > 1 && word === word.toUpperCase()) return swap.toUpperCase();
    if (word[0] === word[0].toUpperCase()) return swap[0].toUpperCase() + swap.slice(1);
    return swap;
  }

  // stretch last letter of word by 2-4 times
  function stretchLastLetter(word, random) {
    return word.replace(/([a-z])([^a-z]*)$/i, function (whole, letter, trailing) {
      return letter + letter.repeat(2 + ((random() * 3) | 0)) + trailing;
    });
  }

  // uwufy word with stuttering, stretching, and random actions
  function uwufyWord(word, random, stretchIt) {
    // a word can have one apostrophe (they're), and punctuation after it
    var wordMatch = /^([a-z]+(?:['\u2019][a-z]+)?)([^a-z]*)$/i.exec(word);
    var swap = wordMatch && WORD_SWAPS[wordMatch[1].toLowerCase().replace("\u2019", "'")];
    var result = swap ? matchCase(swap, wordMatch[1]) + wordMatch[2]
      : word.replace(/[rl]/g, "w").replace(/[RL]/g, "W")
            .replace(/n([aeiou])/g, "ny$1").replace(/N([aeiou])/g, "Ny$1").replace(/N([AEIOU])/g, "NY$1")
            .replace(/ove\b/g, "uv").replace(/OVE\b/g, "UV");
    if (stretchIt) result = stretchLastLetter(result, random);
    if (/^[a-z]/i.test(result) && random() < STUTTER_CHANCE) result = result[0] + "-" + result;
    if (random() < ACTION_CHANCE) result = pickFrom(ACTIONS, random) + " " + result;
    return result;
  }

  // uwufy text and add faces after punctuation
  function uwufy(text, facesOn, faces) {
    var random = makeRandom(text);
    // with html, entries are text and odd entries are tags or entities
    var parts = text.split(/(<[^>]*>|&#?\w+;)/);
    var visibleText = parts.filter(function (part, index) { return index % 2 === 0; }).join(" ");
    var isRealWord = function (word) { return /[a-z]/i.test(word) && !isFace(word); };
    var wordCount = visibleText.split(/\s+/).filter(isRealWord).length;
    // player added their own face, dont add a face.
    var addFaces = facesOn && !containsFace(visibleText);
    var wordsSeen = 0;
    for (var partIndex = 0; partIndex < parts.length; partIndex += 2) {
      parts[partIndex] = parts[partIndex].split(" ").map(function (word) {
        if (!word || isFace(word)) return word;
        if (isRealWord(word)) wordsSeen++;
        // stretch short messages
        var stretchIt = wordCount <= SHORT_MESSAGE_WORDS && wordsSeen === wordCount && isRealWord(word);
        var result = uwufyWord(word, random, stretchIt);
        if (addFaces && /[,.]$/.test(word) && random() < FACE_AFTER_PUNCTUATION_CHANCE) result += " " + pickFrom(faces, random);
        return result;
      }).join(" ");
    }
    var output = parts.join("");
    // if nothing changed and only one part, stretch last word
    if (output === text && wordCount && parts.length === 1) {
      var tokens = output.split(/(\s+)/);
      for (var tokenIndex = tokens.length - 1; tokenIndex >= 0; tokenIndex--) {
        if (isRealWord(tokens[tokenIndex])) { tokens[tokenIndex] = stretchLastLetter(tokens[tokenIndex], random); break; }
      }
      output = tokens.join("");
    }
    if (addFaces && random() < END_FACE_CHANCE) output += " " + pickFrom(faces, random);
    return output;
  }

  // deadlock tail ping so add 1 / ! to it
  function uwufyWithTail(text, facesOn, faces) {
    var exclamationCount = text.match(/!*$/)[0].length;
    var body = text.slice(0, text.length - exclamationCount);
    if (!body.trim()) return text;
    var tailLength = exclamationCount * 2 - 1;
    var tail = exclamationCount ? EXCLAMATION_TAIL.repeat(Math.ceil(tailLength / EXCLAMATION_TAIL.length)).slice(0, tailLength) : "";
    return uwufy(body, facesOn, faces) + tail;
  }

  // =========== PANELS ===========
  var contextPanel = $.GetContextPanel();
  var rootPanel = contextPanel;
  for (var depth = 0; depth < 48 && rootPanel.GetParent && rootPanel.GetParent(); depth++) rootPanel = rootPanel.GetParent();

  function isAlive(panel) { try { return !!(panel && panel.IsValid && panel.IsValid()); } catch (error) { return false; } }

  // hidden sliders that save the settings in unused convars
  var storeSliders = {};
  function getStoreSlider(store) {
    var slider = storeSliders[store.panelId];
    if (isAlive(slider)) return slider;
    slider = rootPanel.FindChildTraverse(store.panelId);
    if (!isAlive(slider)) {
      slider = $.CreatePanel("CitadelSettingsSlider", contextPanel, store.panelId, { convar: store.convar,
        min: "0", max: String(store.max), snap: String(store.snap), percentage: "false", textentry: "false",
        updateonvaluechange: "true", text: " " });
      slider.style.width = "240px"; slider.style.height = "30px";
      slider.style.x = "-10000px"; slider.style.y = "-10000px";
      slider.style.opacity = "0.01"; slider.hittest = false;
    }
    return (storeSliders[store.panelId] = slider);
  }
  function innerSlider(store) { var slider = getStoreSlider(store); return isAlive(slider) ? slider.FindChildTraverse("Slider") : null; }
  function readStorePosition(store) {
    var inner = innerSlider(store);
    return inner ? Number(inner.value) : 0;
  }
  function writeStorePosition(store, position) {
    var inner = innerSlider(store);
    if (!inner) return;
    inner.value = position;
    try { $.DispatchEvent("SliderValueChanged", inner, position); } catch (error) {}
  }
  // main toggle: middle = off, anything else = on
  function readEnabled() { var position = readStorePosition(ENABLED_STORE); return !(position > 0.25 && position < 0.75); }
  function writeEnabled(enabled) { writeStorePosition(ENABLED_STORE, enabled ? 1 : 0.5); }
  // faces: middle = off, anything else = on
  function readFacesOn() { var position = readStorePosition(FACES_STORE); return !(position > 0.25 && position < 0.75); }
  function writeFacesOn(facesOn) { writeStorePosition(FACES_STORE, facesOn ? 1 : 0.5); }
  // sending: middle = on, anything else = off
  function readSendOn() { var position = readStorePosition(SEND_STORE); return position > 0.25 && position < 0.75; }
  function writeSendOn(sendOn) { writeStorePosition(SEND_STORE, sendOn ? 0.5 : 1); }

  // sent msgs live on the root panel so the chat box and the bubbles both see them
  function readSent() {
    try { return JSON.parse(rootPanel.GetAttributeString(ATTRIBUTE_SENT, "[]")); } catch (error) { return []; }
  }
  function rememberSent(text) {
    var sent = readSent();
    sent.push(text);
    if (sent.length > MAX_REMEMBERED_SENT) sent.shift();
    rootPanel.SetAttributeString(ATTRIBUTE_SENT, JSON.stringify(sent));
  }
  // without formatting, Uwu and Uwu! are the same but Uwu and UWU are diff
  function withoutFormatting(text) { return text.replace(/<[^>]*>|&#?\w+;|\s+/g, ""); }
  function uwufyLabel(label, facesOn, faces) {
    if (!isAlive(label)) return;
    var currentText = label.text;
    if (!currentText || currentText.indexOf("{") !== -1) return; // empty or unresolved {s:...}
    var original = label.GetAttributeString(ATTRIBUTE_ORIGINAL, "");
    var output = label.GetAttributeString(ATTRIBUTE_OUTPUT, "");
    // dont uwuify if msg was sent by player and is uwuified already
    if (!original && readSent().some(function (sentText) { return withoutFormatting(sentText) === withoutFormatting(currentText); })) {
      label.SetAttributeString(ATTRIBUTE_ORIGINAL, currentText);
      label.SetAttributeString(ATTRIBUTE_OUTPUT, currentText);
      return;
    }
    if (original && currentText === original) { label.text = output; return; } // the game put the original back
    if (output && (currentText === output || withoutFormatting(currentText) === withoutFormatting(output))) return;
    var isRepeatPing = !!original && currentText.replace(/!+$/, "") === original.replace(/!+$/, "");
    var timesUwufied = label.GetAttributeInt(ATTRIBUTE_COUNT, 0);
    if (!isRepeatPing && timesUwufied >= MAX_UWUFIES_PER_LABEL) return;
    output = uwufyWithTail(currentText, facesOn, faces);
    label.SetAttributeString(ATTRIBUTE_ORIGINAL, currentText);
    label.SetAttributeString(ATTRIBUTE_OUTPUT, output);
    if (!isRepeatPing) label.SetAttributeInt(ATTRIBUTE_COUNT, timesUwufied + 1);
    label.text = output;
  }

  // =========== SETTINGS ===========
  // makes an ON/OFF row like deadlocks own settings rows
  function addToggleRow(column, rowAbove, rowId, title, isOn, setOn) {
    var row = $.CreatePanel("Panel", column, rowId);
    row.AddClass("SettingsRow");
    $.CreatePanel("Panel", row, "").AddClass("HR1px");
    var shadow = $.CreatePanel("Panel", row, "");
    shadow.AddClass("SettingsRowBackground"); shadow.AddClass("Shadow");
    $.CreatePanel("Panel", row, "").AddClass("SettingsRowBackground");
    var content = $.CreatePanel("Panel", row, "SettingsRowContent");
    var titleLabel = $.CreatePanel("Label", content, "");
    titleLabel.text = title; titleLabel.AddClass("SettingLabel");

    var choiceButtons = [];
    [{ text: "ON", value: true }, { text: "OFF", value: false }].forEach(function (choice) {
      var button = $.CreatePanel("Button", content, "");
      button.style.padding = "4px 12px"; button.style.marginRight = "6px";
      button.style.borderRadius = "3px"; button.style.verticalAlign = "center";
      var buttonLabel = $.CreatePanel("Label", button, "");
      buttonLabel.text = choice.text; buttonLabel.style.fontSize = "17px"; buttonLabel.style.fontWeight = "bold";
      button.SetPanelEvent("onactivate", function () { setOn(choice.value); highlight(choice.value); });
      choiceButtons.push({ button: button, label: buttonLabel, value: choice.value });
    });
    function highlight(pickedValue) {
      choiceButtons.forEach(function (choiceButton) {
        var picked = choiceButton.value === pickedValue;
        choiceButton.button.style.backgroundColor = picked ? "#cdbf9fff" : "#00000066";
        choiceButton.label.style.color = picked ? "#1c1a17" : "#cdbf9f";
      });
    }
    highlight(isOn);
    column.MoveChildAfter(row, rowAbove);
    return row;
  }

  // main toggle row goes under team chat, then faces, then send
  function ensureSettingsRows() {
    var teamChatRow = rootPanel.FindChildTraverse("ChatTeamBinder");
    while (isAlive(teamChatRow) && !teamChatRow.BHasClass("SettingsRow")) teamChatRow = teamChatRow.GetParent();
    var column = isAlive(teamChatRow) ? teamChatRow.GetParent() : null;
    if (!isAlive(column)) return;
    var enabledRow = column.FindChildTraverse(ENABLED_ROW_ID);
    if (!isAlive(enabledRow)) enabledRow = addToggleRow(column, teamChatRow, ENABLED_ROW_ID, "Uwu chat", readEnabled(), writeEnabled);
    var facesRow = column.FindChildTraverse(FACES_ROW_ID);
    if (!isAlive(facesRow)) facesRow = addToggleRow(column, enabledRow, FACES_ROW_ID, "Uwu chat faces :3", readFacesOn(), writeFacesOn);
    if (!isAlive(column.FindChildTraverse(SEND_ROW_ID))) {
      addToggleRow(column, facesRow, SEND_ROW_ID, "Uwu my sent messages", readSendOn(), writeSendOn);
    }
  }

  // =========== SENDING ===========
  // chat.xml's enter key calls UwuChatSubmit() (SetPanelEvent from js got ignored by deadlock)
  // uwufy what u typed then send it like the game does
  // (same CitadelChatInputSubmitted event the buff timer mod uses to send chat)
  var lastSendTime = 0;
  function sendFromChatInput(chatInput) {
    // stop double sends if enter fires twice
    var now = Date.now();
    if (now - lastSendTime < 100) return;
    lastSendTime = now;
    var typed = chatInput.text || "";
    // leave empty msgs and /commands alone
    if (readEnabled() && readSendOn() && typed.trim() && typed[0] !== "/") {
      // no faces with </> cus other ppls bubbles eat them
      var sending = uwufyWithTail(typed, readFacesOn(), FACES_WITHOUT_BRACKETS).slice(0, MAX_MESSAGE_LENGTH);
      rememberSent(sending);
      chatInput.text = sending;
    }
    $.DispatchEvent("CitadelChatInputSubmitted", chatInput);
  }

  // chat.xml calls this on enter, so it has to be global. if anything goes wrong it still sends like normal
  // only the chat box copy sets it (the bubbles copy has no input and would break sending)
  var chatInputPanel = contextPanel.FindChildTraverse("ChatInput");
  if (chatInputPanel) {
    var globalScope = typeof globalThis !== "undefined" ? globalThis : Function("return this")();
    globalScope.UwuChatSubmit = function () {
      try { sendFromChatInput(chatInputPanel); }
      catch (error) {
        $.Msg("[uwu] send failed, sending normally: " + error);
        $.DispatchEvent("CitadelChatInputSubmitted", chatInputPanel);
      }
    };
  }

  // =========== LOOP ===========
  if (contextPanel.GetAttributeString("uwu_loaded", "") === "1") return;
  contextPanel.SetAttributeString("uwu_loaded", "1");

  var messageList = null, isBubbles = false, ticksUntilSettingsCheck = 0;

  function start() {
    messageList = contextPanel.FindChildTraverse("ChatMessages");
    if (!messageList) { messageList = contextPanel.FindChildTraverse("Messages"); isBubbles = !!messageList; }
    if (!messageList) { $.Schedule(0.5, start); return; }
    getStoreSlider(ENABLED_STORE);
    getStoreSlider(FACES_STORE);
    getStoreSlider(SEND_STORE);
    tick();
  }

  function tick() {
    if (!isAlive(messageList)) { messageList = null; $.Schedule(0.5, start); return; }
    if (--ticksUntilSettingsCheck <= 0) {
      ticksUntilSettingsCheck = 3;
      try { ensureSettingsRows(); } catch (error) { $.Msg("[uwu] settings: " + error); }
    }
    // main toggle off, dont uwufy anything (keep checking so turning it back on works)
    if (!readEnabled()) { $.Schedule(0.15, tick); return; }
    var facesOn = readFacesOn();
    var messageCount = messageList.GetChildCount();
    // only newest lines can change, so only check the last 12 lines
    for (var messageIndex = Math.max(0, messageCount - 12); messageIndex < messageCount; messageIndex++) {
      var message = messageList.GetChild(messageIndex);
      if (!message) continue;
      if (isBubbles) { uwufyLabel(message.FindChildTraverse("MessageText"), facesOn, FACES_WITHOUT_BRACKETS); continue; }
      uwufyLabel(message.FindChildTraverse("PingLabel"), facesOn, FACES_WITHOUT_BRACKETS);
      var textPanel = message.FindChildrenWithClassTraverse("Text")[0];
      if (textPanel && textPanel.GetChildCount() > 0) uwufyLabel(textPanel.GetChild(0), facesOn, FACES);
    }
    $.Schedule(0.15, tick);
  }

  start();
})();
