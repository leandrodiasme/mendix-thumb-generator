/**
 * Mendix Thumb Generator
 * Vue 3 via CDN (no build step). Components are plain JS objects with
 * string templates instead of .vue Single File Components, since this
 * project intentionally has no bundler in the loop.
 */

const { createApp, ref, computed, onMounted, onUnmounted, onBeforeUnmount } = Vue;

const TARGET_W = 432;
const TARGET_H = 192;

/* ------------------------------------------------------------
   UploadZone
   Handles file picking, drag & drop, and clipboard paste.
   Emits a base64 data URL upward once a file is read.
------------------------------------------------------------- */
const UploadZone = {
  emits: ['file-loaded'],
  template: `
    <div class="upload-zone" @dragover.prevent @drop.prevent="onDrop">
      <label class="file-button">
        Choose file
        <input type="file" accept="image/*" @change="onFileChange" hidden>
      </label>
      <p class="hint-text">or drop an image here, or press <kbd>Ctrl+V</kbd> to paste a screenshot</p>
    </div>
  `,
  setup(props, { emit }) {
    function readFile(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => emit('file-loaded', e.target.result);
      reader.readAsDataURL(file);
    }

    function onFileChange(e) {
      readFile(e.target.files[0]);
    }

    function onDrop(e) {
      readFile(e.dataTransfer.files[0]);
    }

    function onPaste(e) {
      const items = e.clipboardData?.items || [];
      for (const item of items) {
        if (item.kind === 'file') {
          readFile(item.getAsFile());
        }
      }
    }

    onMounted(() => window.addEventListener('paste', onPaste));
    onUnmounted(() => window.removeEventListener('paste', onPaste));

    return { onFileChange, onDrop };
  }
};

/* ------------------------------------------------------------
   ImageEditor
   Wraps Cropper.js. Exposes getCroppedCanvas() / getFitCanvas()
   so the parent can trigger the export without reaching into
   this component's internals.
------------------------------------------------------------- */
const ImageEditor = {
  props: { imageSrc: { type: String, required: true } },
  emits: ['ready'],
  template: `<div class="image-editor"><img ref="imgEl" :src="imageSrc"></div>`,
  setup(props, { emit, expose }) {
    const imgEl = ref(null);
    let cropper = null;

    onMounted(() => {
      cropper = new Cropper(imgEl.value, {
        aspectRatio: TARGET_W / TARGET_H,
        viewMode: 1,
        autoCropArea: 1,
        ready() {
          const data = cropper.getImageData();
          const incompatible =
            data.naturalWidth > TARGET_W ||
            data.naturalHeight > TARGET_H ||
            Math.abs(data.naturalWidth / data.naturalHeight - TARGET_W / TARGET_H) > 0.01;
          emit('ready', { incompatible });
        }
      });
    });

    onBeforeUnmount(() => {
      if (cropper) cropper.destroy();
    });

    function getCroppedCanvas() {
      return cropper.getCroppedCanvas({
        width: TARGET_W,
        height: TARGET_H,
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high'
      });
    }

    // Resizes the whole image to fit inside 432x192 without cropping,
    // padding the remainder with a white background.
    function getFitCanvas() {
      const data = cropper.getImageData();
      const scale = Math.min(TARGET_W / data.naturalWidth, TARGET_H / data.naturalHeight);
      const drawW = data.naturalWidth * scale;
      const drawH = data.naturalHeight * scale;
      const offsetX = (TARGET_W - drawW) / 2;
      const offsetY = (TARGET_H - drawH) / 2;

      const canvas = document.createElement('canvas');
      canvas.width = TARGET_W;
      canvas.height = TARGET_H;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, TARGET_W, TARGET_H);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        imgEl.value,
        0, 0, data.naturalWidth, data.naturalHeight,
        offsetX, offsetY, drawW, drawH
      );
      return canvas;
    }

    expose({ getCroppedCanvas, getFitCanvas });

    return { imgEl };
  }
};

/* ------------------------------------------------------------
   ControlsPanel
   Building Block name input + "fit instead of crop" toggle.
   Uses two v-model bindings (blockName, fitMode).
------------------------------------------------------------- */
const ControlsPanel = {
  props: {
    blockName: { type: String, default: '' },
    fitMode: { type: Boolean, default: false },
    incompatible: { type: Boolean, default: false },
    fileName: { type: String, default: '' }
  },
  emits: ['update:blockName', 'update:fitMode'],
  template: `
    <div class="controls">
      <div>
        <label class="field-label" for="blockNameInput">Building Block name</label>
        <input
          id="blockNameInput"
          type="text"
          placeholder="e.g. TotalRegistrations"
          :value="blockName"
          @input="$emit('update:blockName', $event.target.value)"
        >
      </div>

      <label class="fit-option">
        <input
          type="checkbox"
          :checked="fitMode"
          @change="$emit('update:fitMode', $event.target.checked)"
        >
        Fit entire image into the frame (no cropping)
      </label>

      <p class="hint-text" v-if="incompatible">
        This image isn't natively 432×192. Check the box above to fit the whole
        image inside the frame with a white background, instead of cropping it.
      </p>

      <p class="file-preview">Will download as: {{ fileName }}</p>
    </div>
  `
};

/* ------------------------------------------------------------
   Root app
   Owns the shared state and orchestrates the three components
   above. No logic lives directly in the template.
------------------------------------------------------------- */
createApp({
  components: { UploadZone, ImageEditor, ControlsPanel },
  template: `
    <div class="page">
      <header class="hero">
        <span class="spec-badge">432 × 192 px</span>
        <h1>Mendix Thumb Generator</h1>
        <p class="subtitle">Turn any screenshot into a pixel-perfect Building Block thumbnail.</p>
        <ol class="steps">
          <li>Upload an image, drag one in, or paste a screenshot with <kbd>Ctrl+V</kbd></li>
          <li>Drag the crop box, or let it auto-fit if the image doesn't match the ratio</li>
          <li>Name your Building Block so the download is ready to drop into Mendix</li>
          <li>Download — always exactly 432×192, no Photoshop required</li>
        </ol>
      </header>

      <main class="workspace">
        <upload-zone v-if="!hasImage" @file-loaded="onFileLoaded"></upload-zone>

        <template v-else>
          <image-editor
            ref="editorRef"
            :image-src="imageSrc"
            @ready="onEditorReady"
          ></image-editor>

          <controls-panel
            :block-name="blockName"
            @update:block-name="blockName = $event"
            :fit-mode="fitMode"
            @update:fit-mode="fitMode = $event"
            :incompatible="incompatible"
            :file-name="fileName"
          ></controls-panel>

          <div class="actions">
            <button class="btn-secondary" @click="reset">Choose another image</button>
            <button class="btn-primary" @click="download">Download PNG</button>
          </div>
        </template>
      </main>

      <footer class="footer">
        <p>No upload, no server, no tracking — everything happens in your browser.</p>
      </footer>
    </div>
  `,
  setup() {
    const hasImage = ref(false);
    const imageSrc = ref('');
    const blockName = ref('');
    const fitMode = ref(false);
    const incompatible = ref(false);
    const editorRef = ref(null);

    function onFileLoaded(dataUrl) {
      imageSrc.value = dataUrl;
      hasImage.value = true;
    }

    function onEditorReady({ incompatible: inc }) {
      incompatible.value = inc;
      fitMode.value = inc;
    }

    function reset() {
      hasImage.value = false;
      imageSrc.value = '';
      blockName.value = '';
      fitMode.value = false;
      incompatible.value = false;
    }

    const fileName = computed(() => {
      const raw = blockName.value.trim();
      if (!raw) return `building_block_${TARGET_W}x${TARGET_H}.png`;
      const slug = raw
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // strip accents
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '');
      return `${slug || 'building_block'}_${TARGET_W}x${TARGET_H}.png`;
    });

    function downloadCanvas(canvas) {
      canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName.value;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 'image/png');
    }

    function download() {
      if (!editorRef.value) return;
      const canvas = fitMode.value
        ? editorRef.value.getFitCanvas()
        : editorRef.value.getCroppedCanvas();
      downloadCanvas(canvas);
    }

    return {
      hasImage, imageSrc, blockName, fitMode, incompatible, fileName, editorRef,
      onFileLoaded, onEditorReady, reset, download
    };
  }
}).mount('#app');
