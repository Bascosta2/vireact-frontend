import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Check, EyeOff, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/app/Button';
import { track } from '@/lib/analytics';
import {
  DEFAULT_HOME_LAYOUT, HOME_WIDGETS, isDefaultLayout, moveWidget, readHomeLayout, setWidgetHidden, writeHomeLayout,
  type HomeLayout, type HomeWidgetId,
} from './home-layout';

const widgetName = (id: HomeWidgetId) => HOME_WIDGETS.find((w) => w.id === id)?.name;

export function HomeSections({ sections }: { sections: Record<HomeWidgetId, ReactNode> }) {
  const [layout, setLayout] = useState<HomeLayout>(readHomeLayout);
  const [editing, setEditing] = useState(false);
  const visible = layout.order.filter((id) => sections[id] && !layout.hidden.includes(id));

  const save = (next: HomeLayout) => {
    setLayout(next);
    writeHomeLayout(next);
  };

  return (
    <>
      <div className="mb-2 flex flex-wrap items-center justify-end gap-2">
        {editing && !isDefaultLayout(layout) && (
          <Button size="sm" variant="ghost" onClick={() => save(DEFAULT_HOME_LAYOUT)}>
            <RotateCcw aria-hidden="true" />
            Reset layout
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          aria-pressed={editing}
          onClick={() => {
            setEditing((v) => !v);
            if (!editing) track('home_customize_opened', {});
          }}
        >
          {editing ? <Check aria-hidden="true" /> : <SlidersHorizontal aria-hidden="true" />}
          {editing ? 'Done' : 'Customize'}
        </Button>
      </div>
      {editing && layout.hidden.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="app-label">Hidden:</span>
          {layout.hidden.map((id) => (
            <Button key={id} size="sm" variant="secondary" onClick={() => save(setWidgetHidden(layout, id, false))}>
              Show {widgetName(id)}
            </Button>
          ))}
        </div>
      )}
      <div className="space-y-5">
        {visible.map((id, i) => (
          <div key={id}>
            {editing && (
              <div className="mb-2 flex items-center justify-between gap-2 border-b border-line">
                <span className="app-label">{widgetName(id)}</span>
                <span className="flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => save(moveWidget(layout, id, -1, visible))} disabled={i === 0} aria-label={`Move ${widgetName(id)} up`}>
                    <ArrowUp aria-hidden="true" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => save(moveWidget(layout, id, 1, visible))} disabled={i === visible.length - 1} aria-label={`Move ${widgetName(id)} down`}>
                    <ArrowDown aria-hidden="true" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => save(setWidgetHidden(layout, id, true))} aria-label={`Hide ${widgetName(id)}`}>
                    <EyeOff aria-hidden="true" />
                    Hide
                  </Button>
                </span>
              </div>
            )}
            <div inert={editing}>{sections[id]}</div>
          </div>
        ))}
      </div>
    </>
  );
}
