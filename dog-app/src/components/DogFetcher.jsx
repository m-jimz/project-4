import { useEffect, useState } from 'react'
import BanList from './BanList.jsx'

function flattenBreeds(breedMap) {
	return Object.entries(breedMap).flatMap(([breed, subBreeds]) => {
		if (!subBreeds.length) {
			return [{ breed, subBreed: null, label: breed }]
		}

		return subBreeds.map((subBreed) => ({
			breed,
			subBreed,
			label: `${subBreed} ${breed}`,
		}))
	})
}

function buildAttributes(selectedBreed) {
	return [{ key: 'breed', label: 'Breed', value: selectedBreed.label }]
}

export default function DogFetcher() {
	const [breedPool, setBreedPool] = useState([])
	const [selectedBreed, setSelectedBreed] = useState(null)
	const [loading, setLoading] = useState(false)
	const [loadingBreeds, setLoadingBreeds] = useState(true)
	const [error, setError] = useState(null)
	const [banList, setBanList] = useState([])
	const [recentBreedLabels, setRecentBreedLabels] = useState([])

	useEffect(() => {
		let active = true

		async function loadBreeds() {
			try {
				const response = await fetch('https://dog.ceo/api/breeds/list/all')
				if (!response.ok) throw new Error(response.statusText)

				const data = await response.json()
				const allBreeds = flattenBreeds(data.message || {})

				if (active) {
					setBreedPool(allBreeds)
				}
			} catch (e) {
				if (active) {
					setError(e.message)
				}
			} finally {
				if (active) {
					setLoadingBreeds(false)
				}
			}
		}

		loadBreeds()

		return () => {
			active = false
		}
	}, [])

	function toggleBan(attribute) {
		setBanList((currentBanList) => {
			const exists = currentBanList.some(
				(item) => item.key === attribute.key && item.value === attribute.value,
			)

			if (exists) {
				return currentBanList.filter(
					(item) => !(item.key === attribute.key && item.value === attribute.value),
				)
			}

			return [...currentBanList, attribute]
		})
	}

	function isBanned(attributeKey, attributeValue) {
		return banList.some(
			(item) => item.key === attributeKey && item.value === attributeValue,
		)
	}

	async function resolveBreedImage(selectedBreed) {
		const breedPath = selectedBreed.subBreed
			? `https://dog.ceo/api/breed/${selectedBreed.breed}/${selectedBreed.subBreed}/images/random`
			: `https://dog.ceo/api/breed/${selectedBreed.breed}/images/random`

		const response = await fetch(breedPath)
		if (!response.ok) throw new Error(response.statusText)

		const data = await response.json()
		return data.message
	}

	async function fetchDog() {
		setLoading(true)
		setError(null)

		try {
			let availableBreeds = breedPool

			if (!availableBreeds.length) {
				const response = await fetch('https://dog.ceo/api/breeds/list/all')
				if (!response.ok) throw new Error(response.statusText)

				const data = await response.json()
				availableBreeds = flattenBreeds(data.message || {})
				setBreedPool(availableBreeds)
			}

			const allowedBreeds = availableBreeds.filter((breed) => {
				const attributes = buildAttributes(breed)
				return !attributes.some((attribute) => isBanned(attribute.key, attribute.value))
			})

			if (!allowedBreeds.length) {
				throw new Error('No breeds available after applying the breed list.')
			}

			const recentAllowedBreeds = allowedBreeds.filter(
				(breed) => !recentBreedLabels.includes(breed.label),
			)

			const selectionPool = recentAllowedBreeds.length ? recentAllowedBreeds : allowedBreeds
			const breed = selectionPool[Math.floor(Math.random() * selectionPool.length)]
			const imageUrl = await resolveBreedImage(breed)

			setSelectedBreed({ ...breed, imageUrl })
			setRecentBreedLabels((prev) => [breed.label, ...prev].slice(0, 10))
		} catch (e) {
			setError(e.message)
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => {
		if (!loadingBreeds && breedPool.length && !selectedBreed && !loading && !error) {
			fetchDog()
		}
	}, [loadingBreeds, breedPool, selectedBreed, loading, error])

	return (
		<section className="dog-fetcher-shell">
			<div className="dog-fetcher-main">
				<h2>Random Dog</h2>
				<button type="button" onClick={fetchDog} disabled={loading} className="dog-fetcher-button">
					{loading ? 'Loading...' : loadingBreeds ? 'Loading breeds...' : 'Fetch Dog'}
				</button>

				{error && <div className="dog-fetcher-error">{error}</div>}

				{selectedBreed && (
					<div className="dog-card">
						<img src={selectedBreed.imageUrl} alt={selectedBreed.label} className="dog-image" />
						<div className="dog-attribute-list">
							{buildAttributes(selectedBreed).map((attribute) => (
								<button
									type="button"
									key={attribute.key}
									className={`dog-attribute-value ${isBanned(attribute.key, attribute.value) ? 'is-banned' : ''}`}
									onClick={() => toggleBan(attribute)}
								>
									<strong>{attribute.label}:</strong> {attribute.value}
								</button>
							))}
						</div>
					</div>
				)}
			</div>

			<BanList banList={banList} onToggleBan={toggleBan} />
		</section>
	)
}
