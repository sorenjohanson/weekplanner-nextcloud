import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import TaskList from '../TaskList.vue'

function mountTaskList() {
	return mount(TaskList, {
		props: {
			tasks: [],
			newTaskText: '',
		},
		attachTo: document.body,
		global: {
			stubs: {
				draggable: { template: '<div><slot /></div>' },
			},
		},
	})
}

describe('TaskList add button', () => {
	it('emits addTask on click', async () => {
		const wrapper = mountTaskList()
		await wrapper.find('.task-add-btn').trigger('click')
		expect(wrapper.emitted('addTask')).toHaveLength(1)
		wrapper.unmount()
	})

	it('emits addTask on touch pointerup without waiting for click', async () => {
		const wrapper = mountTaskList()
		const button = wrapper.find('.task-add-btn')
		await button.trigger('pointerdown', {
			pointerId: 1,
			pointerType: 'touch',
			clientX: 10,
			clientY: 10,
		})
		await button.trigger('pointerup', {
			pointerId: 1,
			pointerType: 'touch',
			clientX: 10,
			clientY: 10,
		})
		expect(wrapper.emitted('addTask')).toHaveLength(1)

		// A follow-up synthetic click should not add the task twice.
		await button.trigger('click')
		expect(wrapper.emitted('addTask')).toHaveLength(1)
		wrapper.unmount()
	})

	it('swallows the follow-up click if it lands on another element', async () => {
		const wrapper = mountTaskList()
		const button = wrapper.find('.task-add-btn')
		await button.trigger('pointerdown', {
			pointerId: 1,
			pointerType: 'touch',
			clientX: 10,
			clientY: 10,
		})
		await button.trigger('pointerup', {
			pointerId: 1,
			pointerType: 'touch',
			clientX: 10,
			clientY: 10,
		})

		const other = document.createElement('button')
		document.body.appendChild(other)
		const click = new MouseEvent('click', { bubbles: true, cancelable: true })
		other.dispatchEvent(click)
		expect(click.defaultPrevented).toBe(true)
		other.remove()
		wrapper.unmount()
	})

	it('does not emit addTask when a touch turns into a scroll gesture', async () => {
		const wrapper = mountTaskList()
		const button = wrapper.find('.task-add-btn')
		await button.trigger('pointerdown', {
			pointerId: 1,
			pointerType: 'touch',
			clientX: 10,
			clientY: 10,
		})
		await button.trigger('pointerup', {
			pointerId: 1,
			pointerType: 'touch',
			clientX: 10,
			clientY: 40,
		})
		expect(wrapper.emitted('addTask')).toBeUndefined()
		wrapper.unmount()
	})
})
