<!--
  AtroCore Software

  This source file is available under GNU General Public License version 3 (GPLv3).
  Full copyright and license information is available in LICENSE.txt, located in the root directory.

  @copyright  Copyright (c) AtroCore GmbH (https://www.atrocore.com)
  @license    GPLv3 (https://www.gnu.org/licenses/)
-->

<script lang="ts">
    import { Language } from '$lib/core/language';
    import type ActionParams from '$lib/types/ui/action-params';

    import Modal from '$lib/components/modals/Modal/Modal.svelte';
    import ActionButton from '$lib/components/buttons/ActionButton/ActionButton.svelte';
    import MediaSlider from '$lib/components/MediaSlider/MediaSlider.svelte';
    import type { SliderMedia } from '$lib/components/MediaSlider/types/slider-media';

    export let mediaList: SliderMedia[] = [];
    export let currentMediaId: string | null = null;
    export let canLoadMore: boolean = false;
    export let onLoadMore: () => void = () => {
    };
    export let onClose: () => void = () => {
    };

    let slider: MediaSlider;
    let currentMedia: SliderMedia | undefined;
    let isZoomActive: boolean = false;
    let showTransparentBackground: boolean = true;

    const downloadActionParams: ActionParams = {
        style: 'default',
        size: 'small',
        html: `<i class="ph ph-download-simple"></i><span>${Language.translate('Download')}</span>`,
        action: 'download'
    } as ActionParams;

    const zoomActionParams: ActionParams = {
        style: 'default',
        size: 'small',
        tooltip: Language.translate('doubleClickZoom'),
        action: 'zoom'
    } as ActionParams;
    $: zoomActionParams.html = (isZoomActive ? `<i class="ph ph-magnifying-glass-minus"></i>` : `<i class="ph ph-magnifying-glass-plus"></i>`) + `<span>${Language.translate('galleryZoom')}</span>`;

    const transparentActionParams: ActionParams = {
        style: 'default',
        size: 'small',
        action: 'toggleAlpha',
    } as ActionParams;
    $: {
        transparentActionParams.html = (showTransparentBackground ? `<i class="ph ph-checkerboard"></i>` : `<i class="ph ph-square"></i>`) + `<span>${Language.translate('galleryBackground')}</span>`;
        transparentActionParams.disabled = !['png', 'svg', 'tiff', 'webp'].includes(currentMedia?.name.split('.').pop() || '');
    }

    function onDownloadMedia(): void {
        if (!currentMedia) {
            return;
        }

        const link = document.createElement('a');
        link.href = currentMedia.url;
        link.download = currentMedia.name || 'file';
        link.rel = 'noopener';
        link.target = '_self';
        link.click();
    }
</script>

<Modal
    {onClose}
    closeOnEscape={true}
    closeOnBackdrop={true}
    fullWidth={true}
    fullHeight={true}
>
    <div slot="header" class="gallery-header">
        {#if currentMedia}
            <a target="_blank" href={`#File/view/${currentMedia.id}`}>{currentMedia.name}</a>
        {/if}
        <div class="buttons-container">
            {#if currentMedia?.url}
                <ActionButton params={downloadActionParams} on:execute={onDownloadMedia}/>
            {/if}
            <ActionButton params={zoomActionParams} on:execute={() => slider.toggleZoom()}/>
            <ActionButton params={transparentActionParams} on:execute={() => showTransparentBackground = !showTransparentBackground}/>
        </div>
    </div>

    <div class="gallery-body">
        <MediaSlider
            bind:this={slider}
            bind:currentMedia
            bind:isZoomActive
            {mediaList}
            {currentMediaId}
            {canLoadMore}
            {onLoadMore}
            {showTransparentBackground}
        />
    </div>
</Modal>

<style>
    .gallery-header {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        justify-content: space-between;
        align-items: baseline;
    }

    .gallery-header > a {
        color: var(--primary-font-color);
        overflow-wrap: anywhere;
    }

    .gallery-header > .buttons-container {
        display: flex;
        align-items: center;
        gap: 10px;
    }

    .gallery-body {
        height: 100%;
    }

    @media screen and (max-width: 768px) {
        .gallery-header > .buttons-container {
            flex-basis: 100%;
        }
    }
</style>
