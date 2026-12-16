extends SceneTree
## Renders a chapter and saves screenshots. Needs a display (xvfb-run):
##   godot --rendering-driver opengl3 --path . -s res://tests/shot.gd -- <chapter> <out-dir> [touch]

var game
var frame := 0
var out := ""
var chapter := 0


func _init() -> void:
	var args := OS.get_cmdline_user_args()
	out = args[1] if args.size() > 1 else "user://"
	game = load("res://scenes/main.tscn").instantiate()
	game.touch_mode = args.size() > 2
	root.add_child(game)
	chapter = int(args[0]) - 1 if args.size() else 0


func _process(_dt: float) -> bool:
	frame += 1
	if frame == 1:
		game.start(chapter)
	if frame == 30:
		_save("start")
	# Walk toward the first walker and swing, then dodge.
	if frame == 31 or frame == 140:
		var k := InputEventKey.new()
		k.keycode = KEY_W
		k.physical_keycode = KEY_W
		k.pressed = frame == 31
		Input.parse_input_event(k)
	if frame > 100 and frame < 150 and frame % 12 == 0:
		game.action("attack")
	if frame == 150:
		_save("fight")
	if frame == 151:
		game.pause()
	if frame == 160:
		_save("pause")
		game.menu()
	if frame == 170:
		_save("menu")
		return true
	return false


func _save(name: String) -> void:
	var img := root.get_viewport().get_texture().get_image()
	img.save_png(out.path_join(name + ".png"))
	print("saved ", name, "  hp=", game.p.get("hp"), " z=", snappedf(game.p.get("z", 0), 0.1), " n=", game.w.get("n"))
