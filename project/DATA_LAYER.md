# NewPythonTutor — Data Layer Reference

> Source: [livinNector/live-py-tutor](https://github.com/livinNector/live-py-tutor) — a Pyodide-backed fork of Philip Guo's [Online Python Tutor](https://github.com/pgbovine/OnlinePythonTutor/). The Python side is `run.py` (a concatenation of `pg_encoder.py`, `pg_logger.py`, `generate_json_trace.py`). The frontend (`opt-live.bundle.js`) consumes the produced JSON.
>
> This document describes **everything our redesign needs to render**.

---

## 1. The top-level shape

The trace generator returns one JSON document:

```jsonc
{
  "code": "def factorial(n):\n    ...",   // the source string the user typed
  "trace": [ <step>, <step>, <step>, ... ]  // every snapshot, in execution order
}
```

The visualizer is a **pure function of `(trace, currentStep)`** — every snapshot is fully self-contained.

Pyodide runs the user's code under a `bdb`-based debugger subclass (`PGLogger`). On every `user_call` / `user_line` / `user_return` / `user_exception` event, a step is appended to the trace.

Hard cap: `MAX_EXECUTED_LINES = 1000`. Beyond that, a synthetic `instruction_limit_reached` step is added.

---

## 2. The step (atomic snapshot)

Each entry of `trace` is a JSON object with these fields:

| Field | Type | Notes |
|---|---|---|
| `line` | `int` | 1-indexed source line. The line *about to* / *just* execute, depending on the event. |
| `event` | string enum | See §2.1 below. |
| `func_name` | string | The name of the topmost frame. `<module>` for top-level. `<lambda>` may include a `<line N>` suffix. |
| `globals` | `{ varName: <encoded value> }` | Module-level vars at this step. |
| `ordered_globals` | `string[]` | Insertion-order names. May be a **superset** of `keys(globals)` — names that were `del`'d remain in this list (so the UI can show "previously a global" if desired). |
| `stack_to_render` | `Frame[]` | Bottom→top of the call stack. See §3. |
| `heap` | `{ [smallId: number]: <encoded heap object> }` | Every compound object reachable at this step. See §4. |
| `stdout` | string | **Cumulative** print output. To get "what was printed at THIS step", diff against the previous step's `stdout`. |
| `exception_msg` | string? | Only when `event === "exception"`. Format: `"NameError: name 'x' is not defined"`. |
| `probe_exprs` | `{ [expr]: <encoded value> }`? | Optional watch expressions, evaluated at this step (skipped silently on eval error). |
| `custom_module_name` | string? | Set when stepping inside a non-`__main__` module. |

### 2.1 The `event` enum

| event | meaning | typical UI treatment |
|---|---|---|
| `step_line` | About to execute `line`. Most common. | Highlight that line. |
| `call` | Just entered a function. New frame on top. | Animate frame push. |
| `return` | Function returned. Frame is still in `stack_to_render` and exposes `__return__` in its locals. | Animate the return value, then pop. |
| `exception` | Caught at this frame. `exception_msg` is set. | Red flash on the line. |
| `uncaught_exception` | Last entry; program died. | Terminal error state. |
| `raw_input` | Program asked for input. The trace is paused; UI must collect a string and re-run. | Modal / inline prompt. |
| `mouse_input` | Like `raw_input` but for `mouse_input()`. Rare. | (Same.) |
| `instruction_limit_reached` | Hit the 1000-step cap. | Banner. |

**Subtlety:** at a `call` event, the world is identical to the next `step_line` — both are valid "frame just pushed" snapshots. The Python side has assertions for this. Treat them as one logical instant.

---

## 3. The Frame (entries of `stack_to_render`)

```jsonc
{
  "func_name": "factorial",
  "is_highlighted": true,            // is this the currently-executing frame?
  "is_parent": false,                // a lexical-parent frame kept around for closures
  "is_zombie": false,                // already returned but kept (cumulative mode / closure parent)
  "parent_frame_id_list": [3, 1],    // chain of *lexical* parents, for closure visualization
  "frame_id": 7,                     // monotonically assigned in call order
  "unique_hash": "factorial_f7",     // stable across snapshots — animation key
  "encoded_locals": {                // local variables (encoded values, see §4)
    "n": 4,
    "__return__": 24                 // synthetic: the return value, only on `return` events
  },
  "ordered_varnames": ["n", "__return__"]   // insertion-order names
}
```

**Stable identity.** The same logical frame keeps the same `frame_id` and `unique_hash` across consecutive trace steps. **Use these as React keys** for slide-in / slide-out animations.

**Zombies.** When `cumulative_mode = false` (default), exited frames disappear unless they're the lexical parent of a still-live closure. When `cumulative_mode = true`, *all* frames stick around with `is_zombie = true`.

**`is_parent`.** A frame that's a **lexical** (not call-stack) parent of another live frame — used to draw closure environment chains.

**`__return__`.** A synthetic local injected by the debugger holding the function's return value. It's only present on `event === "return"` (and the immediate next step before the frame is popped). Treat it as a separate "return slot," not a normal variable, in the UI.

---

## 4. Encoded values (the encoder mini-language)

Every value the user touches is encoded into a tagged-array form so it round-trips cleanly through JSON and so **aliasing is preserved**.

### 4.1 Primitives — passthrough, with three exceptions

| Python value | JSON |
|---|---|
| `None` | `null` |
| `True` / `False` | `true` / `false` |
| `42`, `"hi"` | `42`, `"hi"` |
| `3.14` | `3.14` (rounded to 4 sig figs) |
| `float('inf')` | `["SPECIAL_FLOAT", "Infinity"]` |
| `float('-inf')` | `["SPECIAL_FLOAT", "-Infinity"]` |
| `float('nan')` | `["SPECIAL_FLOAT", "NaN"]` |
| `3.0` | `["SPECIAL_FLOAT", "3.0"]`  *(so it doesn't print as `3` and look like an int)* |

### 4.2 References — `["REF", id]`

A compound value never appears inline. Instead it's referenced:

```jsonc
"fruits": ["REF", 7]
```

…and `heap[7]` holds the actual object. **Two variables holding the same list will have the same `["REF", 7]`** — that's how aliasing is preserved end-to-end.

### 4.3 Heap object shapes (entries of `heap`)

`heap[id]` is always an array whose first element is a tag:

| Tag | Shape | Notes |
|---|---|---|
| `LIST` | `["LIST", v1, v2, …]` | values are encoded (primitive or `REF`) |
| `TUPLE` | `["TUPLE", v1, …]` | |
| `SET` | `["SET", v1, …]` | iteration order = insertion order in CPython 3.7+ |
| `DICT` | `["DICT", [k1,v1], [k2,v2], …]` | both key and value are encoded |
| `INSTANCE` | `["INSTANCE", "ClassName", [attr, val], …]` | regular object instance |
| `INSTANCE_PPRINT` | `["INSTANCE_PPRINT", "ClassName", "<__str__ output>", [attr, val], …]` | when class defines a meaningful `__str__` |
| `CLASS` | `["CLASS", "Name", [supers...], [attr, val], …]` | the class object itself |
| `FUNCTION` | `["FUNCTION", "factorial(n)", parentFrameIdOrNull, [[argname, encDefault], …]?]` | the parent frame id is for closures; the trailing default-args list is optional |
| `module` | `["module", "math"]` | imported module — not recursed into |
| `HEAP_PRIMITIVE` | `["HEAP_PRIMITIVE", "int", 42]` | only when `render_heap_primitives = true` (the "render all on heap" toggle) |
| `IMPORTED_FAUX_PRIMITIVE` | `["IMPORTED_FAUX_PRIMITIVE", "imported list"]` | opaque label — for things from external modules; do **not** recurse |
| *fallback* | `["<typeName>", "<str(value)>"]` | catch-all for unrecognized types |

### 4.4 Filtered keys

These names are filtered out before encoding (see `IGNORE_VARS` and the dict-encoding path in `pg_encoder.py`):

- Globals/locals: `__builtins__`, `__name__`, `__exception__`, `__doc__`, `__package__`
- Dict items: `__module__`, `__return__`, `__locals__` (these are skipped *inside* dicts, but `__return__` is preserved as a frame-level synthetic local)
- Instance attrs: `__doc__`, `__module__`, `__return__`, `__dict__`, `__locals__`, `__weakref__`, `__qualname__`

### 4.5 User-controlled hiding (source-comment directives)

The Python side honors two magic comments:

- `#pythontutor_hide: x, _*` — hide variables matching these glob patterns from the trace.
- `#pythontutor_hide_type: MyClass, dict` — render objects of these types as opaque badges (via `IMPORTED_FAUX_PRIMITIVE`-like labels) instead of recursing.

Both accept Unix shell globs.

### 4.6 Breakpoints

Lines whose source ends with `#break` become breakpoints. When breakpoints exist, only steps at-or-around a breakpoint line are kept in the trace. (Exceptions are always kept.)

---

## 5. Aliasing & mutation — the conceptual heart

The encoder gives us **two distinguishable kinds of state change**:

1. **Rebinding** — a frame's local now points at a different object. The old value's REF disappears from that variable; a new REF takes its place. (`x = []` → `x = [1]` rebinds `x`.)
2. **Mutation** — the same REF persists; the heap object at that id has different contents than the previous step. (`x.append(1)` mutates.)

Diff-mode in our redesign should color these differently. Suggested:
- **Rebind** → variable label flashes (the *binding* changed).
- **Mutate** → heap object glows (the *contents* changed).
- **New object** → REF first appears; gentle entrance animation.
- **GC'd object** → REF no longer reachable from any frame; fade out.

The set of REFs in `heap` at step *n* vs step *n−1* tells you exactly which objects appeared/disappeared.

---

## 6. Stdin / stdout

- `stdout` is a single cumulative string at every step. To show what was printed *during* the previous transition: `step.stdout.slice(prev.stdout.length)`.
- Stdin is **not** in the trace per se. Instead, the program runs until it hits `input()`, at which point a `raw_input` step terminates the trace. The frontend collects the user's response and **re-runs the program from scratch** with that response queued. The Python side has `raw_input_wrapper` whose `input_string_queue` is pre-loaded.
- This means the URL share format encodes inputs alongside the code (the existing tool uses `rawInputLstJSON=[…]` in the hash).
- **Implication for our UI:** the "stdin" panel is essentially a list of pre-supplied input lines that the program will consume in order. Live edits to it trigger re-execution.

---

## 7. Identifiers we can rely on (animation keys)

For React / D3 keys across snapshots:

| Thing | Key |
|---|---|
| A frame | `frame.unique_hash` (or `frame_id`) |
| A heap object | `smallId` (the dict key in `heap`) |
| A variable in a frame | `frame.unique_hash + ":" + varName` |
| A global | `"global:" + varName` |
| A heap-object element | `smallId + "[i]"` for lists/tuples; `smallId + ":" + key` for dicts/instances |

**Caveat for force-directed layouts:** when an object is mutated, the key stays the same — we want it to. But its *position* in a list (index) is meaningful for layout; if the list is re-ordered, animate.

---

## 8. Things the data layer doesn't give us (yet)

- **No "what just happened" string.** The event tells you call/return/line, but pedagogical narration ("`fruits` got a new item appended") must be derived by diffing.
- **No source-position-in-line info.** We know the line; we don't know which expression/sub-AST is "the active one." If we want the kind of inline-value annotations Bret Victor's demos do, we need to either (a) re-parse the source and pick a heuristic spot, or (b) extend `run.py` to emit AST positions.
- **No per-step duration.** All steps are equal-weight in the timeline. If we want a "wall clock" view (rare loops fast, recursion slow), we'd need to instrument it.
- **`probe_exprs`** is a powerful escape hatch — we can evaluate arbitrary expressions at every step without touching `run.py`. Good for "watch" panels.

---

## 9. Minimal example — what you'd actually see

For:

```py
fruits = ['apple', 'kiwi']
aliases = fruits
fruits.append('cherry')
```

Step 3 (after the append) looks roughly like:

```jsonc
{
  "line": 3,
  "event": "step_line",
  "func_name": "<module>",
  "globals": {
    "fruits":  ["REF", 1],
    "aliases": ["REF", 1]
  },
  "ordered_globals": ["fruits", "aliases"],
  "stack_to_render": [
    {
      "func_name": "<module>",
      "is_highlighted": true, "is_parent": false, "is_zombie": false,
      "parent_frame_id_list": [],
      "frame_id": 1, "unique_hash": "<module>_f1",
      "encoded_locals": {},
      "ordered_varnames": []
    }
  ],
  "heap": {
    "1": ["LIST", "apple", "kiwi", "cherry"]
  },
  "stdout": ""
}
```

Both `fruits` and `aliases` carry `["REF", 1]` — same id. That's the aliasing signal we'll lean on hard in the visualization.
