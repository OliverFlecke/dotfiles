local mc_ns = vim.api.nvim_create_namespace("nvim.multicursor")
local keymap = vim.keymap.set

-- Sets forward search pattern for word under cursor and stays on current word
local function init_word_search() vim.cmd("normal! *N1Q") end

-- Helper to check if any extra cursors are currently active in the buffer
local function has_multicursors() return #vim.api.nvim_buf_get_extmarks(0, mc_ns, 0, -1, {}) > 0 end

keymap("n", "<Esc>", function()
	if has_multicursors() then
		vim.api.nvim_buf_clear_namespace(0, mc_ns, 0, -1)
	else
		vim.cmd("nohlsearch")
	end
end, { desc = "Clear multicursors or search highlight" })

keymap("n", "<M-d>", function()
	if not has_multicursors() then
		init_word_search()
	else
		vim.cmd("normal! n1Q1q=")
	end
end, { desc = "Add cursor at next match of word" })
keymap("n", "<M-S-d>", function()
	if not has_multicursors() then
		init_word_search()
	else
		vim.cmd("normal! N1Q1q=")
	end
end, { desc = "Add cursor at previous match of word" })

keymap({ "n", "x" }, "<C-M-k>", "2q=Qk1q=", { desc = "Add cursor above" })
keymap({ "n", "x" }, "<C-M-j>", "2q=Qj1q=", { desc = "Add cursor below" })
