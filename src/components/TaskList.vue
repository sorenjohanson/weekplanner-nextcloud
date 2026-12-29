<script setup lang="ts">
import type { Task } from '../types'

import draggable from 'vuedraggable'
import TaskItem from './TaskItem.vue'

defineProps<{
	tasks: Task[]
	newTaskText: string
}>()

const emit = defineEmits<{
	'update:tasks': [tasks: Task[]]
	'update:newTaskText': [text: string]
	change: [evt: { added?: { element?: Task }, removed?: { element?: Task } }]
	edit: [task: Task]
	toggleDone: [taskId: string]
	addTask: []
}>()

// On touch devices, tapping the add button while the input is focused can
// blur the input and dismiss the virtual keyboard before the browser
// synthesizes a click. The resulting viewport/layout shift may then prevent
// the click from firing at all. Handle the add on pointerup for touch/pen
// before that default action runs.
//
// Adding the task immediately inserts a new row above the add button, so the
// browser's follow-up click can land on the newly inserted task checkbox
// instead of the button. Swallow that next click at the document capture
// phase before it reaches whatever is now under the pointer.
let pendingPointerId: number | null = null
let pointerStart: { x: number, y: number } | null = null
let clickSuppressor: ((event: MouseEvent) => void) | undefined
let suppressTimer: ReturnType<typeof setTimeout>

function suppressNextClick() {
	const listener = (event: MouseEvent) => {
		event.preventDefault()
		event.stopPropagation()
		document.removeEventListener('click', listener, true)
		clearTimeout(suppressTimer)
		clickSuppressor = undefined
	}
	clickSuppressor = listener
	document.addEventListener('click', listener, true)
	suppressTimer = setTimeout(() => {
		document.removeEventListener('click', listener, true)
		clickSuppressor = undefined
	}, 1000)
}

function onAddPointerDown(event: PointerEvent) {
	if (clickSuppressor) {
		document.removeEventListener('click', clickSuppressor, true)
		clearTimeout(suppressTimer)
		clickSuppressor = undefined
	}
	if (event.pointerType === 'mouse') {
		pendingPointerId = null
		pointerStart = null
		return
	}
	pendingPointerId = event.pointerId
	pointerStart = { x: event.clientX, y: event.clientY }
}

function onAddPointerUp(event: PointerEvent) {
	if (event.pointerId !== pendingPointerId || !pointerStart) {
		return
	}
	const moved = Math.abs(event.clientX - pointerStart.x) > 10
		|| Math.abs(event.clientY - pointerStart.y) > 10
	pendingPointerId = null
	pointerStart = null
	if (moved) {
		return
	}
	event.preventDefault()
	suppressNextClick()
	emit('addTask')
}

function onAddPointerCancel(event: PointerEvent) {
	if (event.pointerId !== pendingPointerId) {
		return
	}
	pendingPointerId = null
	pointerStart = null
}

function onAddClick() {
	emit('addTask')
}
</script>

<template>
	<div class="day-tasks">
		<draggable
			:modelValue="tasks"
			group="weekGroup"
			itemKey="id"
			class="task-list"
			:delay="200"
			:delayOnTouchOnly="true"
			@update:modelValue="$emit('update:tasks', $event)"
			@change="$emit('change', $event)">
			<template #item="{ element }: { element: Task }">
				<TaskItem
					:task="element"
					@edit="$emit('edit', $event)"
					@toggleDone="$emit('toggleDone', $event)" />
			</template>
		</draggable>
		<div class="task-add">
			<input
				:value="newTaskText"
				class="task-input"
				placeholder="Add task…"
				@input="$emit('update:newTaskText', ($event.target as HTMLInputElement).value)"
				@keydown.enter="$emit('addTask')">
			<button
				type="button"
				class="task-add-btn"
				aria-label="Add task"
				@pointerdown="onAddPointerDown"
				@pointerup="onAddPointerUp"
				@pointercancel="onAddPointerCancel"
				@mousedown.prevent
				@click="onAddClick">
				+
			</button>
		</div>
	</div>
</template>

<style scoped>
.day-tasks {
	flex: 1;
	display: flex;
	flex-direction: column;
}

.task-list {
	flex: 1;
	padding: 2px;
}

.task-add {
	display: flex;
	padding: 2px 4px;
	gap: 4px;
	flex-shrink: 0;
	border-top: 1px solid var(--color-border-dark);
	position: relative;
	z-index: 1;
	background-color: var(--color-main-background);
}

.task-input {
	flex: 1;
	border: none;
	background: transparent;
	padding: 4px 8px;
	font-size: 13px;
	color: var(--color-main-text);
	outline: none;
}

.task-input::placeholder {
	color: var(--color-text-maxcontrast);
}

.task-add-btn {
	background: none;
	border: none;
	cursor: pointer;
	color: var(--color-primary-element);
	font-size: 20px;
	padding: 0 8px;
	line-height: 1;
}

.task-add-btn:hover {
	color: var(--color-primary-element-hover);
}

@media (max-width: 768px) {
	.task-list {
		min-height: 100px;
	}

	.task-add {
		border-bottom: 3px solid var(--color-border-dark);
	}
}
</style>
