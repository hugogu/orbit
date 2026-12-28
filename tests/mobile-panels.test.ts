import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import PanelTitle, { dismissDistance } from '../components/panel-title';
import { Dialog } from '../components/ui/dialog';
import { Sheet } from '../components/ui/sheet';
import LayoutSettings from '../components/layout-settings';
import { compactQuery } from '../hooks/use-compact-layout';

void test('short forms dismiss after a quarter of the sheet, full panels cap the drag', () => {
  assert.equal(dismissDistance(320), 80);
  assert.equal(dismissDistance(760), 96);
});

void test('drag and tab orientation use the same compact breakpoint as the layout', () => {
  const styles = readFileSync(new URL('../app/mobile-panels.css', import.meta.url), 'utf8');
  assert.ok(styles.includes(`@media ${compactQuery} {`));
});

void test('compact sky-event categories wrap using localized label widths and keep touch targets', () => {
  const styles = readFileSync(
    new URL('../app/mobile-panels.css', import.meta.url),
    'utf8',
  );
  const list = styles.match(
    /\.sky-events-dialog\[role='dialog'\] \[role='tablist'\]\s*\{([^}]+)\}/,
  )?.[1];
  const tab = styles.match(
    /\.sky-events-dialog\[role='dialog'\] \[role='tablist'\] \[role='tab'\]\s*\{([^}]+)\}/,
  )?.[1];
  assert.match(list ?? '', /flex-wrap:\s*wrap;/);
  assert.match(tab ?? '', /flex:\s*1 1 min-content;/);
  assert.match(tab ?? '', /min-width:\s*44px;/);
});

void test('draggable titles retain the dialog and sheet heading semantics', () => {
  for (const sheet of [false, true]) {
    const markup = renderToStaticMarkup(
      createElement(
        sheet ? Sheet : Dialog,
        { open: true },
        createElement(
          PanelTitle,
          { sheet, onDismiss: () => {} },
          'Observation',
        ),
      ),
    );
    assert.match(markup, /<h2 [^>]+>Observation<\/h2>/);
    assert.ok(
      markup.includes(`data-slot="${sheet ? 'sheet' : 'dialog'}-title"`),
    );
  }
});

void test('grouped layout settings keep labeled controls and the locked distance explanation', () => {
  const markup = renderToStaticMarkup(
    createElement(LayoutSettings, {
      realSizes: true,
      scale: 'illustrated',
      distanceLocked: true,
      actionLabels: false,
      onRealSizesChange: () => {},
      onScaleChange: () => {},
      onActionLabelsChange: () => {},
    }),
  );
  for (const id of ['real-sizes', 'scale', 'action-labels']) {
    assert.ok(markup.includes(`for="${id}"`));
    assert.ok(markup.includes(`id="${id}"`));
  }
  assert.equal(markup.match(/role="switch"/g)?.length, 3);
  assert.match(
    markup,
    /<[^>]*id="scale"[^>]*disabled|<[^>]*disabled[^>]*id="scale"/,
  );
  assert.match(markup, /当前专题使用固定距离模式/);
});
