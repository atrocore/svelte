<!--
  AtroCore Software

  This source file is available under GNU General Public License version 3 (GPLv3).
  Full copyright and license information is available in LICENSE.txt, located in the root directory.

  @copyright  Copyright (c) AtroCore GmbH (https://www.atrocore.com)
  @license    GPLv3 (https://www.gnu.org/licenses/)
-->

<script lang="ts">
    import { onMount } from 'svelte';
    import { Language } from '$lib/core/language';
    import { Metadata } from '$lib/core/metadata';
    import { LayoutManager } from '$lib/core/layout-manager';
    import { ApiClient } from '$lib/core/api-client';
    import { Notifier } from '$lib/dom/notifier';
    import BaseHeader from '$lib/components/headers/BaseHeader/BaseHeader.svelte';
    import CollapsiblePanel from '$lib/components/CollapsiblePanel/CollapsiblePanel.svelte';
    import Bool from '$lib/components/fields/Bool/Bool.svelte';
    import Text from '$lib/components/fields/Text/Text.svelte';
    import Markdown from '$lib/components/fields/Markdown/Markdown.svelte';
    import Wysiwyg from '$lib/components/fields/Wysiwyg/Wysiwyg.svelte';
    import VarcharEdit from '$lib/components/fields/Varchar/VarcharEdit/VarcharEdit.svelte';
    import IntEdit from '$lib/components/fields/Int/IntEdit/IntEdit.svelte';
    import FloatEdit from '$lib/components/fields/Float/FloatEdit/FloatEdit.svelte';

    /**
     * A settings page of the administration, built from the layout "Settings/<page>" of the page and the definitions of the
     * fields in the entity Settings: the layout lists the panels and the fields of the page, the type of a field tells what
     * edits it. A module adds a setting to its page with the field in the entityDefs of Settings and a row of the layout,
     * without any change of this component.
     */
    export let page: string;

    type Panel = { label?: string, rows: Array<Array<{ name: string } | false>> };

    // what edits a field of the type: a component that reads its value by fetch(), or one that tells it by the event change
    const editors: Record<string, { component: any, byEvent?: boolean }> = {
        bool: { component: Bool },
        text: { component: Text },
        markdown: { component: Markdown },
        wysiwyg: { component: Wysiwyg },
        varchar: { component: VarcharEdit, byEvent: true },
        int: { component: IntEdit, byEvent: true },
        float: { component: FloatEdit, byEvent: true },
    };

    let panels: Panel[] = [];
    let values: Record<string, any> = {};
    let initial: Record<string, any> = {};
    let refs: Record<string, any> = {};
    let saving: boolean = false;
    let loaded: boolean = false;

    function getFieldDefs(name: string): Record<string, any> {
        return Metadata.get(['entityDefs', 'Settings', 'fields', name]) || {};
    }

    function getNames(): string[] {
        const names: string[] = [];
        panels.forEach((panel) => panel.rows.forEach((row) => row.forEach((cell) => {
            if (cell && cell.name && !names.includes(cell.name)) {
                names.push(cell.name);
            }
        })));

        return names;
    }

    function loadLayout(): Promise<Panel[]> {
        return new Promise((resolve) => {
            LayoutManager.get('Settings', page, null, null, (layout: any) => {
                resolve(Array.isArray(layout) ? layout : (layout?.layout ?? []));
            }, false, true);
        });
    }

    onMount(async () => {
        const [settings, layout] = await Promise.all([ApiClient.get<Record<string, any>>('settings'), loadLayout()]);
        panels = layout;
        getNames().forEach((name) => {
            const type = getFieldDefs(name).type;
            values[name] = type === 'bool' ? !!settings[name] : (settings[name] ?? null);
        });
        initial = { ...values };
        loaded = true;
    });

    function onChange(name: string, event: CustomEvent) {
        values[name] = event.detail;
    }

    async function save() {
        saving = true;
        try {
            const data: Record<string, any> = {};
            getNames().forEach((name) => {
                const editor = editors[getFieldDefs(name).type];
                if (editor && !editor.byEvent) {
                    Object.assign(data, refs[name].fetch());
                } else if (editor) {
                    data[name] = values[name];
                }
            });

            const changed = Object.keys(data).some((name) => data[name] !== initial[name]);
            await ApiClient.patch('settings', data);
            values = { ...values, ...data };
            initial = { ...values };
            Notifier.notify(Language.translate('Saved'), 'success');
            if (changed) {
                // the metadata and the layouts are loaded once at start, and a setting may change them
                setTimeout(() => window.location.reload(), 800);
            }
        } catch (e) {
            Notifier.notify(Language.translate('Error occurred'), 'danger');
        } finally {
            saving = false;
        }
    }

    const breadcrumbs = [
        {url: '#Admin', label: Language.translate('Administration')},
        {url: '#', label: Language.translate(page, 'labels', 'Admin'), className: 'header-title'}
    ];
</script>

<div class="page-header">
    <BaseHeader {breadcrumbs} scope="Admin" id={page}>
        <button
                on:click={save}
                disabled={!loaded || saving}
                style="margin-top: 10px"
                class="primary action"
                type="button"
        >{Language.translate('Save')}</button>
    </BaseHeader>
</div>

{#if loaded}
    <div class="record settings-content">
        <div class="detail">
            <div class="overview">
                <div class="middle">
                    {#each panels as panel, index}
                        <CollapsiblePanel name={`${page}-${index}`} title={panel.label ? Language.translate(panel.label, 'labels', 'Settings') : ''}>
                            {#each panel.rows as row}
                                <div class="row">
                                    {#each row as cell}
                                        <div class="col-sm-6">
                                            {#if cell && cell.name}
                                                {@const editor = editors[getFieldDefs(cell.name).type]}
                                                <div class="row">
                                                    <div class="col-xs-12 cell form-group">
                                                        <label class="control-label" for={cell.name}>
                                                            <span
                                                                    class="label-text"
                                                                    title={Language.translate(cell.name, 'tooltips', 'Settings')}
                                                            >{Language.translate(cell.name, 'fields', 'Settings')}</span>
                                                        </label>
                                                        <div class="field">
                                                            {#if !editor}
                                                                <span class="text-muted">The field type "{getFieldDefs(cell.name).type}" is not supported by the settings page.</span>
                                                            {:else if editor.byEvent}
                                                                <svelte:component
                                                                        this={editor.component}
                                                                        name={cell.name}
                                                                        value={values[cell.name]}
                                                                        on:change={(event) => onChange(cell.name, event)}
                                                                />
                                                            {:else}
                                                                <svelte:component
                                                                        this={editor.component}
                                                                        bind:this={refs[cell.name]}
                                                                        name={cell.name}
                                                                        mode="edit"
                                                                        value={values[cell.name]}
                                                                />
                                                            {/if}
                                                        </div>
                                                    </div>
                                                </div>
                                            {/if}
                                        </div>
                                    {/each}
                                </div>
                            {/each}
                        </CollapsiblePanel>
                    {/each}
                </div>
            </div>
        </div>
    </div>
{/if}

<style>
    /* the panels use the whole width of the admin page, like the page header: the content of the page has side margins */
    .settings-content {
        margin: 20px -20px 0 -10px;
    }

    @media screen and (min-width: 768px) {
        .settings-content {
            margin-left: -20px;
        }
    }
</style>
