(function () {
'use strict';
var FB = window.FB;
var META = (window.FORMALBIO || {}).meta;
var PY_BOOT = [
'import hashlib, io, json, site, sys, time, zipfile',
'_GRAPHS = {}',
'def formalbio_install(path, expected):',
'    raw = open(path, "rb").read()',
'    got = hashlib.sha256(raw).hexdigest()',
'    if got != expected:',
'        raise RuntimeError("The package build sha256 is " + got + ", not " + expected)',
'    zipfile.ZipFile(io.BytesIO(raw)).extractall(site.getsitepackages()[0])',
'    import importlib',
'    importlib.invalidate_caches()',
'    import formalbio',
'    from formalbio import profiles',
'    verified = profiles.verify_all()',
'    manifest = (profiles._data_root() / "manifest.json").read_bytes()',
'    return json.dumps({"version": formalbio.__version__, "files_verified": len(verified),',
'                       "manifest_sha256": hashlib.sha256(manifest).hexdigest(),',
'                       "python": sys.version.split()[0], "wheel_sha256": got})',
'def _out(value):',
'    value = json.loads(json.dumps(value))',
'    text = json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":"))',
'    return json.dumps({"ok": True, "result": value, "digest": hashlib.sha256(text.encode("utf-8")).hexdigest()})',
'def formalbio_call(method, payload):',
'    import formalbio',
'    from formalbio.graph import Graph',
'    try:',
'        args = json.loads(payload)',
'        if method == "judge":',
'            return _out(formalbio.judge(args["record"], args["profile"]).to_json())',
'        if method == "check":',
'            return _out(formalbio.check(args["record"], args.get("profile", "library")).to_json())',
'        if method == "graph":',
'            profile = args["profile"]',
'            graph = formalbio.build_graph(args["records"], profile, tokens=args.get("tokens") or None,',
'                                          include_outside_l1=(profile == "library"))',
'            value = json.loads(json.dumps(graph.to_json()))',
'            _GRAPHS[args["key"]] = Graph.from_json(value)',
'            return _out(value)',
'        if method == "withdraw":',
'            report = formalbio.withdraw(_GRAPHS[args["key"]], tokens=args.get("tokens", []),',
'                                        contracts=args.get("contracts", []), conditions=args.get("conditions", []),',
'                                        defeaters=args.get("defeaters", []), problematic=bool(args.get("problematic")))',
'            return _out(report.to_json())',
'        if method == "case_withdraw":',
'            t0 = time.perf_counter()',
'            key = args["key"]',
'            if key not in _GRAPHS:',
'                records = args["records"]',
'                rows = args.get("tokens")',
'                if rows is not None:',
'                    papers = {r["paper_id"] for r in records}',
'                    rows = [r for r in rows if r["paper_id"] in papers]',
'                graph = formalbio.build_graph(records, args["profile"], tokens=rows,',
'                                              include_outside_l1=bool(args.get("outside_l1")))',
'                _GRAPHS[key] = Graph.from_json(json.loads(json.dumps(graph.to_json())))',
'            w = args["withdraw"]',
'            report = formalbio.withdraw(_GRAPHS[key], tokens=w["tokens"], contracts=w["contracts"],',
'                                        conditions=w["conditions"], defeaters=w["defeaters"],',
'                                        problematic=bool(w["problematic"]))',
'            value = json.loads(json.dumps(report.to_json()))',
'            text = json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":"))',
'            return json.dumps({"ok": True, "summary": value["summary"], "changes": len(value["changes"]),',
'                               "digest": hashlib.sha256(text.encode("utf-8")).hexdigest(),',
'                               "ms": round((time.perf_counter() - t0) * 1000)})',
'        raise ValueError("Unknown method " + method)',
'    except Exception as exc:',
'        return json.dumps({"ok": False, "error": str(exc), "kind": type(exc).__name__})',
''
].join('\n');


function engineSource() {
return function makeEngine(scope) {
var py = null;
var callFn = null;
return {
init: function (msg, cancelled) {
return scope.loadPyodide({ indexURL: msg.indexURL }).then(function (loaded) {
if (cancelled && cancelled()) throw { stage: 'cancelled', message: 'cancelled after the deadline' };
py = loaded;
try {
py.FS.writeFile('formalbio.whl', new Uint8Array(msg.wheel));
py.runPython(msg.boot);
var info = py.globals.get('formalbio_install')('formalbio.whl', msg.sha256);
callFn = py.globals.get('formalbio_call');
return info;
} catch (err) {
var text = String(err && err.message || err);
throw { stage: text.indexOf('The package build sha256 is') >= 0 ? 'integrity' : 'install', message: text };
}
}, function (err) {
if (err && err.stage) throw err;
throw { stage: 'network', message: String(err && err.message || err) };
});
},
call: function (method, payload) { return callFn(method, payload); }
};
};
}
function workerMain() {
var engine = null;
self.onmessage = function (event) {
var msg = event.data;
if (msg.type === 'init') {
try {
self.importScripts(msg.indexURL + 'pyodide.js');
} catch (err) {
self.postMessage({ type: 'init', ok: false, stage: 'network', error: 'pyodide.js could not be loaded: ' + err.message });
return;
}
engine = makeEngine(self);
engine.init(msg).then(function (info) {
self.postMessage({ type: 'init', ok: true, info: info });
}, function (err) {
self.postMessage({ type: 'init', ok: false, stage: err && err.stage || 'install', error: String(err && err.message || err) });
});
} else if (msg.type === 'call') {
var out;
try { out = engine.call(msg.method, msg.payload); }
catch (err) { out = JSON.stringify({ ok: false, error: String(err && err.message || err), kind: 'RuntimeError' }); }
self.postMessage({ type: 'call', id: msg.id, out: out });
}
};
}
function wheelBytes() {
var w = window.FORMALBIO_WHEEL;
var bin = atob(w.base64);
var bytes = new Uint8Array(bin.length);
for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
return bytes;
}
var listeners = [];
var runtime = FB.runtime = {
state: 'idle', info: null, error: null, cause: null, thread: null,
onState: function (fn) { listeners.push(fn); fn(runtime); }
};
function setState(state, extra) {
runtime.state = state;
Object.keys(extra || {}).forEach(function (k) { runtime[k] = extra[k]; });
listeners.forEach(function (fn) { try { fn(runtime); } catch (e) { console.error(e); } });
}
var DEADLINE = 90000;
var pending = {};
var nextId = 1;
var worker = null;
var mainEngine = null;
var loadTimer = null, wheelTimer = null, pageScript = null;
var attempt = 0;
var readyResolve, readyReject;
function newReady() {
runtime.ready = new Promise(function (resolve, reject) { readyResolve = resolve; readyReject = reject; });
runtime.ready.catch(function () {   });
}
newReady();
 
var wheelStatus = window.FORMALBIO_WHEEL ? 'loaded' : 'pending';
if (document.addEventListener) {
document.addEventListener('load', function (e) {
if (e.target && e.target.id === 'wheel-data') { wheelStatus = 'loaded'; wheelArrived(); }
}, true);
document.addEventListener('error', function (e) {
if (e.target && e.target.id === 'wheel-data') {
wheelStatus = 'failed';
if (runtime.state === 'loading') finishInit(attempt, false, null, 'The package build did not load.', 'wheel');
}
}, true);
}
function finishInit(at, ok, infoText, error, cause) {
if (at !== attempt || runtime.state !== 'loading') return; 
clearTimeout(loadTimer);
clearTimeout(wheelTimer);
if (ok) {
var info;
try { info = JSON.parse(infoText); }
catch (err) { finishInit(at, false, null, 'The Python runtime returned invalid metadata.', 'install'); return; }
setState('ready', { info: info });
readyResolve(info);
} else {
if (worker) { worker.terminate(); worker = null; }
if (pageScript) {
pageScript.onload = pageScript.onerror = null;
pageScript.remove(); pageScript = null;
}
setState('failed', { error: error, cause: cause || 'install' });
readyReject(new Error(error));
}
}
function startOnPage(msg, at) {
if (at !== attempt || runtime.state !== 'loading') return;
runtime.thread = 'page';
var script = document.createElement('script');
pageScript = script;
script.src = msg.indexURL + 'pyodide.js';
script.onload = function () {
if (at !== attempt || runtime.state !== 'loading') return;
mainEngine = engineSource()(window);
mainEngine.init(msg, function () { return runtime.state !== 'loading' || at !== attempt; }).then(
function (info) { finishInit(at, true, info); },
function (err) { if (!err || err.stage !== 'cancelled') finishInit(at, false, null, String(err && err.message || err), err && err.stage); });
};
script.onerror = function () { finishInit(at, false, null, 'pyodide.js could not be loaded', 'network'); };
document.head.appendChild(script);
}
function wheelArrived() {
if (runtime.state !== 'loading' || !window.FORMALBIO_WHEEL) return;
clearTimeout(wheelTimer);
startEngine(attempt);
}
runtime.start = function () {
if (runtime.state !== 'idle') return runtime.ready;
attempt += 1;
var at = attempt;
setState('loading', { error: null, cause: null });
if (!META) {
finishInit(at, false, null, 'The site metadata did not load.', 'meta');
return runtime.ready;
}
if (window.FORMALBIO_WHEEL) startEngine(at);
else if (wheelStatus === 'failed') finishInit(at, false, null, 'The package build did not load.', 'wheel');
else {

wheelTimer = setTimeout(function () { finishInit(at, false, null, 'The package build did not load.', 'wheel'); }, DEADLINE);
var wheelScript = document.getElementById('wheel-data');
if (wheelScript) {
wheelScript.addEventListener('load', function () { wheelStatus = 'loaded'; wheelArrived(); }, { once: true });
wheelScript.addEventListener('error', function () { finishInit(at, false, null, 'The package build did not load.', 'wheel'); }, { once: true });
} else finishInit(at, false, null, 'The package build did not load.', 'wheel');
}
return runtime.ready;
};
 
runtime.retry = function () {
if (runtime.state !== 'failed') return runtime.ready;
if (worker) { worker.terminate(); worker = null; }
if (pageScript) { pageScript.onload = pageScript.onerror = null; pageScript.remove(); pageScript = null; }
clearTimeout(loadTimer);
clearTimeout(wheelTimer);
pending = {};
mainEngine = null;
newReady();
setState('idle', { error: null, cause: null, info: null, thread: null });
if (!window.FORMALBIO_WHEEL && wheelStatus === 'failed') {
wheelStatus = 'pending';
var old = document.getElementById('wheel-data');
if (old) old.remove();
var again = document.createElement('script');
again.id = 'wheel-data';
again.src = (old && old.getAttribute && old.getAttribute('src')) || 'wheels/formalbio_wheel.js';
document.body.appendChild(again);
}
return runtime.start();
};
var engineFor = 0;
function startEngine(at) {
if (at !== attempt || runtime.state !== 'loading' || engineFor === at) return;
engineFor = at;
try { bootEngine(at); }
catch (err) { finishInit(at, false, null, String(err && err.message || err), 'wheel'); }
}
function bootEngine(at) {
var bytes = wheelBytes();
loadTimer = setTimeout(function () {
finishInit(at, false, null, 'The Python runtime did not start within 90 seconds.', 'timeout');
}, DEADLINE);
var msg = { type: 'init', indexURL: META.pyodide.url, boot: PY_BOOT, sha256: META.wheel.sha256, wheel: bytes.buffer };
try {
var src = 'var makeEngine = ' + engineSource().toString() + ';\n(' + workerMain.toString() + ')();';
var blob = new Blob([src], { type: 'text/javascript' });
var w = worker = new Worker(URL.createObjectURL(blob));
runtime.thread = 'worker';
w.onmessage = function (event) {
var data = event.data;
if (data.type === 'init') {
if (data.ok) finishInit(at, true, data.info);
else finishInit(at, false, null, data.error, data.stage);
} else if (data.type === 'call') {
var p = pending[data.id];
delete pending[data.id];
if (p) p(data.out);
}
};
w.onerror = function (event) {
if (at === attempt && runtime.state === 'loading' && worker === w) {
w.terminate();
worker = null;
event.preventDefault && event.preventDefault();
startOnPage({ type: 'init', indexURL: META.pyodide.url, boot: PY_BOOT, sha256: META.wheel.sha256, wheel: wheelBytes().buffer }, at);
}
};
w.postMessage(msg, [msg.wheel]);
} catch (err) {
if (worker) worker.terminate();
worker = null;
startOnPage({ type: 'init', indexURL: META.pyodide.url, boot: PY_BOOT, sha256: META.wheel.sha256, wheel: wheelBytes().buffer }, at);
}
}
 
runtime.call = function (method, args) {
return runtime.ready.then(function () {
var payload = JSON.stringify(args);
if (worker) {
return new Promise(function (resolve) {
var id = nextId++;
pending[id] = function (out) { resolve(JSON.parse(out)); };
worker.postMessage({ type: 'call', id: id, method: method, payload: payload });
});
}
return JSON.parse(mainEngine.call(method, payload));
});
};
var CAUSE = {
network: 'The Python runtime could not be loaded from cdn.jsdelivr.net.',
timeout: 'The Python runtime did not start within 90 seconds.',
wheel: 'The formalbio package build shipped with this site did not load.',
integrity: 'The formalbio package build did not match its sha256 and was not run.',
meta: 'The site metadata did not load.'
};
function lastLine(text) {
var lines = String(text || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
return lines.length ? lines[lines.length - 1] : 'no message';
}
 
runtime.describe = function (builtShown) {
var built = builtShown === false ? '' : ' The results shown were computed by formalbio when the site was built.';
if (runtime.state === 'ready') {
var i = runtime.info;
return 'Python ' + i.python + ' in this browser' + (runtime.thread === 'page' ? ' (on the page; a worker could not start)' : '') +
'. formalbio ' + i.version + ', package build sha256 verified, ' + i.files_verified + ' data files match the manifest.';
}
if (runtime.state === 'loading') return 'Loading the Python runtime from cdn.jsdelivr.net.' + built;
if (runtime.state === 'failed') {
var why = CAUSE[runtime.cause] || ('formalbio did not install in the Python runtime: ' + lastLine(runtime.error));
return why + built + ' Try again, or reload the page.';
}
return 'The Python runtime has not started.';
};
})();
