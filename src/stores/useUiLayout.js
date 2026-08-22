import { computed, ref } from "vue";
import initApp from "src/plugins/initApp.js";
import diagramFrame from "src/room/diagram/diagramFrame.js";

/**
 * Theme / layout store built on top of Nuxt UI (`useAppConfig().ui.colors`)
 * and the `dark` class on <html>.
 *
 * It replaces the old PrimeVue based store (`usePrimeLayout`) but keeps the
 * very same public API so that the call sites did not have to change much.
 */

const appState = ref({
	primary: "sky",
	surface: "neutral",
	darkMode: true,
	darkness: true,
});

/** Tailwind `500` shade of every color supported by Nuxt UI, used for swatches. */
const primaryColors = ref([
	{ name: "red", palette: { 500: "#ef4444" } },
	{ name: "orange", palette: { 500: "#f97316" } },
	{ name: "amber", palette: { 500: "#f59e0b" } },
	{ name: "yellow", palette: { 500: "#eab308" } },
	{ name: "lime", palette: { 500: "#84cc16" } },
	{ name: "green", palette: { 500: "#22c55e" } },
	{ name: "emerald", palette: { 500: "#10b981" } },
	{ name: "teal", palette: { 500: "#14b8a6" } },
	{ name: "cyan", palette: { 500: "#06b6d4" } },
	{ name: "sky", palette: { 500: "#0ea5e9" } },
	{ name: "blue", palette: { 500: "#3b82f6" } },
	{ name: "indigo", palette: { 500: "#6366f1" } },
	{ name: "violet", palette: { 500: "#8b5cf6" } },
	{ name: "purple", palette: { 500: "#a855f7" } },
	{ name: "fuchsia", palette: { 500: "#d946ef" } },
	{ name: "pink", palette: { 500: "#ec4899" } },
	{ name: "rose", palette: { 500: "#f43f5e" } },
]);

/** Neutral (surface) scales supported by Nuxt UI. */
const surfaces = ref([
	{ name: "slate", palette: { 500: "#64748b" } },
	{ name: "gray", palette: { 500: "#6b7280" } },
	{ name: "zinc", palette: { 500: "#71717a" } },
	{ name: "neutral", palette: { 500: "#737373" } },
	{ name: "stone", palette: { 500: "#78716c" } },
	{ name: "taupe", palette: { 500: "#64748b" } },
	{ name: "mauve", palette: { 500: "#6b7280" } },
	{ name: "mist", palette: { 500: "#71717a" } },
	{ name: "olive", palette: { 500: "#737373" } },

]);

function isPrimaryName(name) {
	return primaryColors.value.some((c) => c.name === name);
}

function isSurfaceName(name) {
	return surfaces.value.some((c) => c.name === name);
}

export function useUiLayout() {
	// `useAppConfig` is auto-imported by the Nuxt UI vite plugin.
	const appConfig = typeof useAppConfig === "function" ? useAppConfig() : null;

	function setPrimary(value) {
		appState.value.primary = value;
		localStorage.setItem("primaryColors", value);
		if (appConfig) appConfig.ui.colors.primary = value;
	}

	function setSurface(value) {
		appState.value.surface = value;
		localStorage.setItem("surface", value);
		if (appConfig) appConfig.ui.colors.neutral = value;
	}

	function setDarkMode(value) {
		console.error("setDarkMode" , value);
		appState.value.darkMode = value;

		if (value) {
			document.documentElement.classList.add("dark");
			document.documentElement.classList.remove("light");
		} else {
			document.documentElement.classList.remove("dark");
			document.documentElement.classList.add("light");
		}
	}

	function toggleDarkMode() {
		setDarkMode(!appState.value.darkMode);
		initApp.setDarkMode(appState.value.darkMode);
		diagramFrame.sendDarkModeToChild();
	}

	function updateColors(type, colorName) {
		if (type === "primary") {
			setPrimary(isPrimaryName(colorName) ? colorName : "sky");
		} else if (type === "surface") {
			setSurface(isSurfaceName(colorName) ? colorName : "neutral");
		}
	}

	function toggleDarkness() {

		setDarkness(!appState.value.darkness);
	}

	function setDarkness(v) {

		localStorage.setItem("darkness", v);
		appState.value.darkness = v;
		const htmlElement = document.getElementsByTagName("html")[0];
		if (htmlElement) {
			if (v) htmlElement.classList.add("darkness");
			else htmlElement.classList.remove("darkness");
		}
	}

	const isDarkMode = computed(() => appState.value.darkMode);
	const primary = computed(() => appState.value.primary);
	const surface = computed(() => appState.value.surface);
	const darkness = computed(() => appState.value.darkness);

	return {
		primaryColors,
		surfaces,
		isDarkMode,
		primary,
		surface,
		toggleDarkMode,
		setDarkMode,
		setPrimary,
		setSurface,
		updateColors,
		darkness,
		toggleDarkness,
		setDarkness,
	};
}

export default useUiLayout;
