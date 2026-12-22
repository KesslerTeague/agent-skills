# Godot 4 Patterns & Reference Cheatsheet

Copy-ready, strictly typed **Godot 4.x** GDScript patterns aligned with the `game-*` suite (`docs/game/`). Use alongside `../SKILL.md`.

---

## 1. Custom `Resource` Config (`balance.md` / `polish.md`)

Define tuning tables as typed `Resource` classes so values are edited in the Inspector as `.tres` files rather than hardcoded.

```gdscript
# res://core/resources/move_config.gd
class_name MoveConfig
extends Resource

@export_group("Locomotion")
@export var max_speed: float = 7.5
@export var accel: float = 42.0
@export var decel: float = 54.0

@export_group("Feel & Forgiveness")
@export_range(0.0, 0.25, 0.01) var coyote_time: float = 0.09
@export_range(0.0, 0.25, 0.01) var jump_buffer_time: float = 0.12
@export var jump_velocity: float = 8.5
```

```gdscript
# Usage inside a player script (res://entities/player/player.gd)
@export var config: MoveConfig

var _runtime_config: MoveConfig

func _ready() -> void:
	# Duplicate if runtime buffs/modifiers mutate config values;
	# prevents corrupting the shared cached .tres resource.
	_runtime_config = config.duplicate() as MoveConfig
```

---

## 2. Typed Signals, "Call Down, Signal Up" & Minimal `EventBus`

Keep direct parent-child logic local (`parent` calls child methods, `child` emits typed signals). Reserve `EventBus` (Autoload) strictly for cross-cutting notifications consumed by HUD, audio, and scoring.

```gdscript
# res://autoload/event_bus.gd (Autoload: EventBus)
extends Node

signal player_damaged(peer_id: int, amount: int, new_hp: int)
signal item_dropped(item_path: NodePath, world_pos: Vector3)
signal round_state_changed(state_name: StringName)
signal comedy_event_triggered(kind: StringName, world_pos: Vector3)
```

```gdscript
# res://entities/components/health_component.gd
class_name HealthComponent
extends Node

signal damaged(amount: int, current: int, maximum: int)
signal depleted()

@export var max_hp: int = 100
var hp: int

func _ready() -> void:
	hp = max_hp

func apply_damage(amount: int) -> void:
	if amount <= 0 or hp <= 0:
		return
	var applied: int = mini(amount, hp)
	hp -= applied
	damaged.emit(applied, hp, max_hp)
	if hp == 0:
		depleted.emit()
```

```gdscript
# Parent wires child signal up and calls child methods down
@export var owner_peer_id: int = 1
@onready var health: HealthComponent = $HealthComponent

func _ready() -> void:
	health.damaged.connect(_on_damaged)
	health.depleted.connect(_on_depleted)

func _on_damaged(amount: int, current: int, _maximum: int) -> void:
	EventBus.player_damaged.emit(owner_peer_id, amount, current)

func _on_depleted() -> void:
	# Trigger ragdoll or respawn state
	pass
```

---

## 3. Scene-Owned Reset & Pause Mode (`architecture.md` / `ui.md`)

Own the active level/match inside a dedicated container node so resetting a round destroys all transient timers, physics bodies, joints, and round-scoped listeners automatically.

```gdscript
# res://autoload/game_manager.gd (Autoload: GameManager)
extends Node

enum State { MENU, LOBBY, PLAYING, RESULTS }

var state: State = State.MENU
var _match_container: Node = null
var _current_scene: Node = null

func register_match_container(container: Node) -> void:
	_match_container = container

func load_match_scene(scene: PackedScene) -> void:
	clear_match_scene()
	_current_scene = scene.instantiate()
	_match_container.add_child(_current_scene)
	state = State.PLAYING
	EventBus.round_state_changed.emit(&"playing")

func clear_match_scene() -> void:
	if is_instance_valid(_current_scene):
		_current_scene.queue_free()
		_current_scene = null
```

```gdscript
# Solo pause menu vs. Multiplayer non-blocking overlay
# Solo: set PauseOverlay.process_mode = Node.PROCESS_MODE_WHEN_PAUSED in Inspector.
func toggle_pause(is_multiplayer: bool, pause_overlay: Control, first_button: Control) -> void:
	var opening: bool = not pause_overlay.visible
	pause_overlay.visible = opening
	if not is_multiplayer:
		get_tree().paused = opening
	if opening:
		first_button.grab_focus()
```

---

## 4. Godot 4 Multiplayer: Authority Table, `@rpc`, Spawner & Sync

### Authority & Replication Decision Table

| System | Authority | Godot 4 Mechanism | Rate / Reliability | Client Handling |
| --- | --- | --- | --- | --- |
| Lobby roster, ready state, round start | Host (Peer `1`) | `@rpc("authority", "call_local", "reliable")` | Event-driven | Update lobby UI; load scene on host RPC |
| Spawn/despawn players, props, hazards | Host (Peer `1`) | `MultiplayerSpawner` on `SpawnRoot` | Event-driven | Auto-instantiated from Auto Spawn List |
| Player movement (casual co-op) | Owning Peer (input/sync child) *or* Host | `MultiplayerSynchronizer` on child (`set_multiplayer_authority(owner_peer_id)`) while `Player` root stays Host (`1`) | `0.05`s (`20 Hz`), `unreliable_ordered` | Smooth visual mesh toward synced transform |
| Interactive physics props (`RigidBody`) | Host (Peer `1`) | `MultiplayerSynchronizer` (pos, rot, linear_vel) | `0.05`–`0.1`s (`10–20 Hz`), sleep-culled | Interpolate visual; never simulate competing collisions |
| Ragdoll launch / shove comedy | Host (Peer `1`) | `@rpc("authority", "call_local", "reliable")` impulse + root sync | Discrete event + `10 Hz` root pos | Trigger local ragdoll + impulse; **never sync per-bone** |
| Damage, grab/drop, score, quota | Host (Peer `1`) | Client requests via `@rpc("any_peer", "call_local", "reliable")` | Event-driven | Host validates sender, applies rule, broadcasts result |
| Hitstop, screen shake, local SFX | Local Peer | Local `Tween` / camera trauma only | Local only | Never pause `SceneTree` or shake remote peers |

### Minimal Listen-Server Setup (`ENetMultiplayerPeer`) & Disconnect Cleanup

```gdscript
# res://autoload/network_manager.gd (Autoload: NetworkManager)
extends Node

signal roster_updated(players: Dictionary)

const DEFAULT_PORT: int = 7777
const MAX_PLAYERS: int = 4

# peer_id -> { "name": String, "ready": bool }
var players: Dictionary = {}
var _pending_name: String = "Player"

func _ready() -> void:
	multiplayer.peer_connected.connect(_on_peer_connected)
	multiplayer.peer_disconnected.connect(_on_peer_disconnected)
	multiplayer.connected_to_server.connect(_on_connected_to_server)
	multiplayer.connection_failed.connect(_on_connection_failed)
	multiplayer.server_disconnected.connect(_on_server_disconnected)

func host_game(display_name: String, port: int = DEFAULT_PORT) -> Error:
	leave_game()
	var peer := ENetMultiplayerPeer.new()
	var err: Error = peer.create_server(port, MAX_PLAYERS - 1)
	if err != OK:
		return err
	multiplayer.multiplayer_peer = peer
	players = { 1: { "name": display_name.left(20), "ready": false } }
	roster_updated.emit(players)
	return OK

func join_game(address: String, display_name: String, port: int = DEFAULT_PORT) -> Error:
	leave_game()
	_pending_name = display_name.left(20)
	var peer := ENetMultiplayerPeer.new()
	var err: Error = peer.create_client(address, port)
	if err != OK:
		return err
	multiplayer.multiplayer_peer = peer
	return OK

func leave_game() -> void:
	if multiplayer.multiplayer_peer:
		multiplayer.multiplayer_peer.close()
		multiplayer.multiplayer_peer = null
	players.clear()
	roster_updated.emit(players)

func _on_connected_to_server() -> void:
	_register_player.rpc_id(1, _pending_name)

func _on_connection_failed() -> void:
	leave_game()

@rpc("any_peer", "call_local", "reliable")
func _register_player(display_name: String) -> void:
	if not multiplayer.is_server():
		return
	var sender_id: int = multiplayer.get_remote_sender_id()
	if sender_id == 0:
		sender_id = multiplayer.get_unique_id()
	players[sender_id] = { "name": display_name.left(20), "ready": false }
	_sync_roster.rpc(players)

@rpc("authority", "call_local", "reliable")
func _sync_roster(updated_players: Dictionary) -> void:
	players = updated_players
	roster_updated.emit(players)

func _on_peer_connected(_id: int) -> void:
	if multiplayer.is_server():
		_sync_roster.rpc(players)

func _on_peer_disconnected(id: int) -> void:
	if not multiplayer.is_server():
		return
	players.erase(id)
	_sync_roster.rpc(players)
	# Match scene listens to roster_updated / peer_disconnected to:
	# 1) Force-drop any item held by `id`
	# 2) Free the player node under SpawnRoot (MultiplayerSpawner despawns on peers)
	# 3) Re-evaluate alive count and quota so the match cannot soft-lock

func _on_server_disconnected() -> void:
	leave_game()
	# Return cleanly to Main Menu
```

### Safe `@rpc` Validation & Root-Anchor Ragdoll Impulse

```gdscript
# On a networked Player node spawned by MultiplayerSpawner under SpawnRoot.
# Keep Player root authority as Host (peer 1) so Host can broadcast @rpc("authority")
# effects on any Player; store the controlling peer in `owner_peer_id` (and assign
# client multiplayer authority only to a dedicated child InputSync node if needed).
@export var owner_peer_id: int = 1

@rpc("any_peer", "call_local", "reliable")
func request_shove(target_path: NodePath, impulse: Vector3) -> void:
	if not multiplayer.is_server():
		return
	var sender_id: int = multiplayer.get_remote_sender_id()
	if sender_id == 0:
		sender_id = multiplayer.get_unique_id()
	if sender_id != owner_peer_id:
		return # Reject spoofed requests from other peers
	var clamped: Vector3 = impulse.limit_length(18.0)
	var target: Node = get_node_or_null(target_path)
	if target and target.has_method("apply_ragdoll_launch"):
		target.apply_ragdoll_launch.rpc(clamped)

@rpc("authority", "call_local", "reliable")
func apply_ragdoll_launch(impulse: Vector3) -> void:
	# Valid because target Player root keeps Host (peer 1) authority.
	# Play local ragdoll collapse + comedy SFX; only root position/velocity
	# is replicated via MultiplayerSynchronizer (never per-bone transforms).
	EventBus.comedy_event_triggered.emit(&"ragdoll_launch", global_position)
```

### Transport Swap Note (`WebSocketMultiplayerPeer`)
For browser builds or NAT-relay lobbies, swap `ENetMultiplayerPeer` for `WebSocketMultiplayerPeer` (`create_server(port)` / `create_client("wss://...")`). Keep the exact same `MultiplayerSpawner`, `MultiplayerSynchronizer`, and `@rpc` gameplay code.

### Quick Multi-Instance Local Launch Flags
In Godot 4, open **Debug → Customize Run Instances**, enable 2–4 instances, and add per-instance Launch Arguments (`-- --host` on instance 1, `-- --join` on instances 2–4):

```gdscript
func _check_dev_launch_args() -> void:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	if "--host" in args:
		NetworkManager.host_game("Host")
	elif "--join" in args:
		NetworkManager.join_game("127.0.0.1", "Friend")
```

### Brief C# Interop Equivalents (When Using Godot 4 .NET)
- `@export` → `[Export]` | `@onready` → cache in `_Ready()` via `GetNode<T>("...")`
- `signal foo(hp: int)` → `[Signal] public delegate void FooEventHandler(int hp);`
- `@rpc("any_peer", "call_local", "reliable")` → `[Rpc(MultiplayerApi.RpcMode.AnyPeer, CallLocal = true, TransferMode = MultiplayerPeer.TransferModeEnum.Reliable)]`
- Cross-language calls between GDScript and C# must pass `Variant`-compatible types (`int`, `float`, `String`, `Vector3`, `Node`, `Resource`, `Godot.Collections.Array/Dictionary`).

---

## 5. Godot 3 → Godot 4 Pitfall Trap Table

Never emit the left-hand Godot 3 forms; always use the right-hand Godot 4 APIs:

| Legacy Godot 3 (Avoid) | Modern Godot 4 (Use) |
| --- | --- |
| `yield(timer, "timeout")` | `await timer.timeout` |
| `KinematicBody2D` / `KinematicBody3D` | `CharacterBody2D` / `CharacterBody3D` |
| `velocity = move_and_slide(velocity, Vector2.UP)` | Set `velocity` + `up_direction`, then call `move_and_slide()` (no args) |
| `Spatial` | `Node3D` |
| `export var speed = 5` / `onready var x = $X` | `@export var speed: float = 5.0` / `@onready var x: Node = $X` |
| `obj.connect("sig", self, "_on_sig")` | `obj.sig.connect(_on_sig)` |
| `emit_signal("sig", arg)` | `sig.emit(arg)` |
| `puppet` / `master` / `remotesync` / `rset` | `@rpc("authority"\|"any_peer", "call_local"\|"call_remote", "reliable"\|"unreliable_ordered")` + `MultiplayerSynchronizer` |
| `NetworkedMultiplayerENet` | `ENetMultiplayerPeer` |
| `get_tree().network_peer` / `is_network_master()` | `multiplayer.multiplayer_peer` / `is_multiplayer_authority()` |
| `scene.instance()` | `scene.instantiate()` |
| `Tween` child node + `interpolate_property(...)` | `var tw := create_tween(); tw.tween_property(node, "scale", Vector2.ONE, 0.12)` |
| `File.new()` / `to_json()` / `parse_json()` | `FileAccess.open(path, mode)` / `JSON.stringify()` / `JSON.parse_string()` |
| `pause_mode = PAUSE_MODE_PROCESS` | `process_mode = Node.PROCESS_MODE_WHEN_PAUSED` (or `PROCESS_MODE_ALWAYS`) |
| `rand_range(a, b)` | `randf_range(a, b)` / `randi_range(a, b)` |
| `TileMap` (deprecated in 4.3+) | `TileMapLayer` |
