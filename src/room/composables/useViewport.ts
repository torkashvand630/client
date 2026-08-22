import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

const width = ref<number>(typeof window !== 'undefined' ? window.innerWidth : 1440);
const height = ref<number>(typeof window !== 'undefined' ? window.innerHeight : 900);
let listeners = 0;

function onResize(): void {
  width.value = window.innerWidth;
  height.value = window.innerHeight;
}

/** Shared reactive viewport size (a single window listener for the whole app). */
export function useViewport() {
  onMounted(() => {
    if (listeners === 0) window.addEventListener('resize', onResize, { passive: true });
    listeners += 1;
    onResize();
  });

  onBeforeUnmount(() => {
    listeners -= 1;
    if (listeners === 0) window.removeEventListener('resize', onResize);
  });

  return {
    width,
    height,
    isMobile: computed(() => width.value < 768),
    isCompact: computed(() => width.value < 1100),
    isDesktop: computed(() => width.value >= 1100)
  };
}
