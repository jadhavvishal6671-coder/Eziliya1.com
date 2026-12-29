import React, { useMemo, useRef, useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { toast } from 'react-toastify'
import axios from 'axios'
import styles from './PeopleHomeFinalReport.module.css'
import quickStyles from '../../components/au small finance/Ausmallfinanceform.module.css'
import StageCalculater from '../../components/stage calculater/StageCalculater'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import logopng from '../../assets/logo.png'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export default function PeopleHomefinanceReport() {
  const location = useLocation()
  const [formData, setFormData] = useState(() => location.state?.formData ?? {})
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false)
  const [showCalculator, setShowCalculator] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [savedReportId, setSavedReportId] = useState(null)
  const reportRef = useRef(null)

  useEffect(() => {
    console.log('=== FINAL REPORT LOADED ===');
    console.log('Location state:', location.state);
    console.log('Form data from state:', location.state?.formData);
    console.log('Number of fields received:', Object.keys(location.state?.formData || {}).length);

    if (location.state?.formData && Object.keys(location.state.formData).length > 0) {
      console.log('Setting form data in final report...');
      console.log('Sample fields from navigation:', {
        applicantsName: location.state.formData.applicantsName,
        dateOfTechnicalInitiation: location.state.formData.dateOfTechnicalInitiation,
        proposalIdApplicationNo: location.state.formData.proposalIdApplicationNo
      });
      // FIXED: Replace entire formData instead of merging
      setFormData(location.state.formData);
      console.log('Form data set successfully');
    } else {
      console.warn('âš ï¸ No form data received from navigation state');
    }
  }, [location.state])

  const pdfFileName = useMemo(() => {
    const safe = (v) =>
      String(v || '')
        .trim()
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
        .replace(/\s+/g, '_')
        .slice(0, 60)

    const date = new Date()
    const yyyy = String(date.getFullYear())
    const mm = String(date.getMonth() + 1).padStart(2, '0')
    const dd = String(date.getDate()).padStart(2, '0')

    const base =
      safe(formData.proposalIdApplicationNo) ||
      safe(formData.applicantsName) ||
      `report_${yyyy}${mm}${dd}`

    return `TECHNICAL_VALUATION_${base}_${yyyy}${mm}${dd}.pdf`
  }, [formData.applicantsName, formData.proposalIdApplicationNo])

  // Save report to MongoDB
  const handleSaveReport = async () => {
    if (isSaving) return;

    setIsSaving(true);
    try {
      const token = localStorage.getItem('token');

      if (!token) {
        toast.error('Please login to save the report');
        return;
      }

      const reportData = {
        ...formData,
        status: 'draft',
        assignedTo: 'office-engineer',
        workflowStage: 'office-engineer'
      };

      let response;
      // Get formId from location state or savedReportId
      const formId = location.state?.formId || savedReportId;

      if (!formId) {
        toast.error('No form ID found. Please start from the form page.');
        return;
      }

      // Update the existing form with final report data
      response = await axios.put(
        `${API_BASE_URL}/ausmall-finance-form/${formId}`,
        reportData
      );

      setSavedReportId(formId);
      toast.success('Final Report saved successfully!');

      console.log('Report saved:', response.data);
    } catch (error) {
      console.error('Error saving report:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to save report';
      toast.error(`Save failed: ${errorMessage}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Helper: prepare a cloned table element for clean PDF rendering
  const prepareTableClone = (tableEl, clonedDoc) => {
    clonedDoc.querySelectorAll('button').forEach(btn => { btn.style.display = 'none' })
    tableEl.querySelectorAll('input[type="file"]').forEach(input => {
      const parent = input.parentElement
      if (parent && !parent.querySelector('img')) { parent.style.display = 'none' } else { input.style.display = 'none' }
    })
    tableEl.querySelectorAll('label').forEach(label => {
      const f = label.getAttribute('for') || ''
      if (f.includes('Upload') || f.includes('photo') || f.includes('Photo') || label.textContent.includes('Upload')) label.style.display = 'none'
    })
    const rowsToRemove = []
    tableEl.querySelectorAll('tr').forEach(row => {
      const hasFile = row.querySelector('input[type="file"]')
      const hasPhotoLabel = row.querySelector('label[for*="photo"], label[for*="Photo"]')
      if (hasFile || hasPhotoLabel) {
        let valid = false
        row.querySelectorAll('img').forEach(img => { if (img.src && img.src !== '' && img.src !== 'null' && !img.src.includes('logo')) valid = true })
        if (!valid) rowsToRemove.push(row)
      }
    })
    rowsToRemove.forEach(row => row.parentNode && row.parentNode.removeChild(row))
    tableEl.style.backgroundColor = '#ffffff'
    tableEl.style.borderCollapse = 'collapse'
    tableEl.style.width = '100%'
    tableEl.style.margin = '0'
    tableEl.style.padding = '0'
    tableEl.querySelectorAll('td, th').forEach(cell => {
      cell.style.backgroundColor = '#ffffff'; cell.style.color = '#000000'; cell.style.border = '1px solid #000000'; cell.style.padding = '8px'
    })
    tableEl.querySelectorAll('input:not([type="file"]), textarea, select').forEach(input => {
      const value = input.value || input.getAttribute('value') || ''
      const span = clonedDoc.createElement('span')
      span.textContent = value
      span.style.cssText = 'display:inline-block;width:100%;padding:4px 6px;font-family:Arial,sans-serif;font-size:13px;font-weight:500;color:#000;background:#fff;border:none;box-sizing:border-box;line-height:1.4;white-space:pre-wrap;word-break:break-word;'
      input.parentNode.replaceChild(span, input)
    })
    tableEl.querySelectorAll('label, h1, h2, h3, h4, h5, h6, p, span, div').forEach(el => {
      if (el.style.display === 'none') return
      if (!el.style.color || el.style.color === 'transparent') el.style.color = '#000000'
      el.style.opacity = '1'; el.style.visibility = 'visible'
    })
    tableEl.querySelectorAll('name').forEach(el => {
      if (el.style.display === 'none') return
      if (!el.style.color) el.style.color = 'green'
      el.style.opacity = '1'; el.style.visibility = 'visible'
    })
    tableEl.querySelectorAll('img').forEach(img => {
      img.style.display = 'block'; img.style.visibility = 'visible'; img.style.opacity = '1'
      if (img.dataset.fixed) {
        // html2canvas does not support object-fit, so lay out the "contain" fit with explicit pixel sizes
        const boxW = parseFloat(img.dataset.boxw)
        const nw = parseFloat(img.dataset.nw)
        const nh = parseFloat(img.dataset.nh)
        const boxH = 300
        if (boxW && nw && nh) {
          const scale = Math.min(boxW / nw, boxH / nh)
          const w = nw * scale
          const h = nh * scale
          img.style.width = `${w}px`
          img.style.height = `${h}px`
          img.style.maxWidth = 'none'
          img.style.objectFit = 'fill'
          img.style.margin = `${(boxH - h) / 2 + 10}px 0 0 ${(boxW - w) / 2}px`
          img.style.backgroundColor = 'transparent'
          const wrap = img.parentElement
          if (wrap) {
            wrap.style.height = `${boxH + 10}px`
            wrap.style.overflow = 'hidden'
          }
        }
        return
      }
      img.style.maxWidth = '100%'; img.style.height = 'auto'
    })
    tableEl.querySelectorAll('caption').forEach(caption => {
      caption.style.display = 'table-caption'; caption.style.captionSide = 'top'; caption.style.backgroundColor = '#ffffff'
      caption.style.padding = '0'; caption.style.margin = '0'; caption.style.border = 'none'; caption.style.width = '100%'; caption.style.textAlign = 'center'
    })
  }

  // Height (px) of canvas content, ignoring blank white rows at the bottom
  const getContentHeightPx = (canvas) => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    const w = canvas.width
    const step = 40
    let bottom = canvas.height
    while (bottom > 0) {
      const h = Math.min(step, bottom)
      const data = ctx.getImageData(0, bottom - h, w, h).data
      for (let y = h - 1; y >= 0; y--) {
        const rowStart = y * w * 4
        for (let x = 0; x < w * 4; x += 4) {
          if (data[rowStart + x] < 250 || data[rowStart + x + 1] < 250 || data[rowStart + x + 2] < 250) return bottom - h + y + 1
        }
      }
      bottom -= h
    }
    return 0
  }

  const handleDownloadPdf = async () => {
    if (!reportRef.current || isDownloadingPdf) return
    setIsDownloadingPdf(true)
    try {
      const prevScrollX = window.scrollX
      const prevScrollY = window.scrollY
      window.scrollTo(0, 0)
      await new Promise((r) => setTimeout(r, 600))
      const allTables = Array.from(reportRef.current.querySelectorAll(':scope > table'))
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true, precision: 16 })
      const margin = 8
      const contentWidthMm = pdf.internal.pageSize.getWidth() - margin * 2
      const contentHeightMm = pdf.internal.pageSize.getHeight() - margin * 2
      let pageIndex = 0
      for (let ti = 0; ti < allTables.length; ti++) {
        const tableEl = allTables[ti]
        const hasAnyImage = tableEl.querySelector('img[src]')
        const hasOnlyFileInputs = !hasAnyImage && tableEl.querySelectorAll('input[type="file"]').length > 0 && tableEl.querySelectorAll('tr').length <= 3
        if (hasOnlyFileInputs) continue
        // Record each fixed-size photo's box width and natural size for the clone
        tableEl.querySelectorAll('img[data-fixed]').forEach(img => {
          img.dataset.boxw = img.clientWidth
          img.dataset.nw = img.naturalWidth
          img.dataset.nh = img.naturalHeight
        })
        let tableCanvas = await html2canvas(tableEl, {
          scale: 2.5, useCORS: true, allowTaint: false, backgroundColor: '#ffffff', logging: false,
          scrollX: 0, scrollY: -window.scrollY, windowWidth: tableEl.scrollWidth, windowHeight: tableEl.scrollHeight,
          width: tableEl.scrollWidth, height: tableEl.scrollHeight, imageTimeout: 15000, removeContainer: true, foreignObjectRendering: false,
          onclone: (clonedDoc, clonedEl) => { clonedEl.style.margin = '0'; clonedEl.style.padding = '0'; prepareTableClone(clonedEl, clonedDoc) },
        })
        if (!tableCanvas.width || !tableCanvas.height) continue
        // The canvas height comes from the original table, but the clone is shortened
        // (hidden buttons / removed photo rows), leaving a blank tail that can spill
        // onto an extra blank page. Crop it, and skip fully blank captures.
        const contentPx = getContentHeightPx(tableCanvas)
        if (!contentPx) continue
        if (contentPx < tableCanvas.height) {
          const cropped = document.createElement('canvas')
          cropped.width = tableCanvas.width
          cropped.height = contentPx
          cropped.getContext('2d', { alpha: false }).drawImage(tableCanvas, 0, 0)
          tableCanvas = cropped
        }
        const pxPerMm = tableCanvas.width / contentWidthMm
        const tableHeightMm = tableCanvas.height / pxPerMm
        if (tableHeightMm <= contentHeightMm) {
          if (pageIndex > 0) pdf.addPage()
          pdf.addImage(tableCanvas.toDataURL('image/jpeg', 0.92), 'JPEG', margin, margin, contentWidthMm, tableHeightMm, undefined, 'FAST')
          pageIndex++
        } else {
          const pageSlicePx = Math.floor(contentHeightMm * pxPerMm)
          const sliceCanvas = document.createElement('canvas')
          sliceCanvas.width = tableCanvas.width
          const sliceCtx = sliceCanvas.getContext('2d', { alpha: false })
          let renderedPx = 0
          while (renderedPx < tableCanvas.height) {
            // Absorb a tiny (rounding-sized) remainder instead of emitting an almost-empty extra page
            const remainingPx = tableCanvas.height - renderedPx
            const slicePx = remainingPx <= pageSlicePx + 4 ? remainingPx : pageSlicePx
            sliceCanvas.height = slicePx
            sliceCtx.fillStyle = '#ffffff'; sliceCtx.fillRect(0, 0, sliceCanvas.width, slicePx)
            sliceCtx.drawImage(tableCanvas, 0, renderedPx, tableCanvas.width, slicePx, 0, 0, tableCanvas.width, slicePx)
            if (pageIndex > 0) pdf.addPage()
            pdf.addImage(sliceCanvas.toDataURL('image/jpeg', 0.92), 'JPEG', margin, margin, contentWidthMm, slicePx / pxPerMm, undefined, 'FAST')
            renderedPx += slicePx; pageIndex++
          }
        }
      }
      if (pageIndex === 0) { toast.error('Could not capture the report. Please try again.'); return }
      pdf.save(pdfFileName)
      toast.success(`PDF downloaded successfully! (${pageIndex} pages)`)
      window.scrollTo(prevScrollX, prevScrollY)
    } catch (err) {
      console.error('PDF export failed:', err)
      const message = err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unknown error'
      toast.error(`PDF generation failed: ${message}`)
      alert(`PDF Error: ${message}\nCheck console for details`)
    } finally {
      setIsDownloadingPdf(false)
    }
  }

  const handleChange = (e) => {
    const target = e.target;
    const { name, type, value, files, checked } = target;

    if (!name) return;

    if (type === 'file') {
      const file = files?.[0] || null;
      setFormData((prev) => ({ ...prev, [name]: file }));
      return;
    }

    if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: checked }));
      return;
    }

    const floorFields = [
      'floorGroundArea', 'floorFirstArea', 'floorSecondArea', 'floorThirdArea',
      'floorFourthArea', 'floorSixthArea', 'floorSeventhArea', 'floorFlatArea'
    ];
    const permFields = [
      'permGroundArea', 'permFirstArea', 'permSecondArea', 'permThirdArea',
      'permFourthArea', 'permSixthArea', 'permSeventhArea', 'permFlatArea'
    ];
    const adoptFields = [
      'adoptGroundArea', 'adoptFirstArea', 'adoptSecondArea', 'adoptThirdArea',
      'adoptFourthArea', 'adoptSixthArea', 'adoptSeventhArea', 'adoptFlatArea'
    ];
    const excessFields = [
      'excessGroundArea', 'excessFirstArea', 'excessSecondArea', 'excessThirdArea',
      'excessFourthArea', 'excessSixthArea', 'excessSeventhArea', 'excessFlatArea'
    ];

    const calcTotal = (fields, changedName, changedValue, prev) =>
      fields.reduce((sum, field) => {
        const v = field === changedName ? changedValue : (prev[field] || '');
        return sum + (parseFloat(v) || 0);
      }, 0);

    setFormData((prev) => {
      const updated = { ...prev, [name]: value };

      if (floorFields.includes(name)) {
        const t = calcTotal(floorFields, name, value, prev);
        updated.floorTotalArea = t > 0 ? t.toFixed(2) : '';
      }
      if (permFields.includes(name)) {
        const t = calcTotal(permFields, name, value, prev);
        updated.permTotalArea = t > 0 ? t.toFixed(2) : '';
      }
      if (adoptFields.includes(name)) {
        const t = calcTotal(adoptFields, name, value, prev);
        updated.adoptTotalArea = t > 0 ? t.toFixed(2) : '';
      }
      if (excessFields.includes(name)) {
        const t = calcTotal(excessFields, name, value, prev);
        updated.excessTotalArea = t > 0 ? t.toFixed(2) : '';
      }

      // Amount = Area Ã— Rate  (Land row)
      if (name === 'areaLand' || name === 'rateLand') {
        const a = parseFloat(name === 'areaLand' ? value : prev.areaLand) || 0;
        const r = parseFloat(name === 'rateLand' ? value : prev.rateLand) || 0;
        updated.amountLand = a > 0 && r > 0 ? (a * r).toFixed(2) : '';
      }
      // Amount = Area Ã— Rate  (Construction row)
      if (name === 'areaConstruction' || name === 'rateConstruction') {
        const a = parseFloat(name === 'areaConstruction' ? value : prev.areaConstruction) || 0;
        const r = parseFloat(name === 'rateConstruction' ? value : prev.rateConstruction) || 0;
        updated.amountConstruction = a > 0 && r > 0 ? (a * r).toFixed(2) : '';
      }
      // Amount = Area Ã— Rate  (Flat/SHOP row)
      if (name === 'areaFlatShop' || name === 'rateFlatShop') {
        const a = parseFloat(name === 'areaFlatShop' ? value : prev.areaFlatShop) || 0;
        const r = parseFloat(name === 'rateFlatShop' ? value : prev.rateFlatShop) || 0;
        updated.amountFlatShop = a > 0 && r > 0 ? (a * r).toFixed(2) : '';
      }

      // Realizable Value After 100% = amountLand + amountConstruction + totalAmenitiesCharges
      // `updated` already has the latest amountLand/amountConstruction from above blocks
      const triggerRealizableFields = [
        'areaLand', 'rateLand', 'areaConstruction', 'rateConstruction',
        'areaFlatShop', 'rateFlatShop', 'totalAmenitiesCharges'
      ];
      if (triggerRealizableFields.includes(name)) {
        const land = parseFloat(updated.amountLand || prev.amountLand || 0) || 0;
        const constr = parseFloat(updated.amountConstruction || prev.amountConstruction || 0) || 0;
        const flatShop = parseFloat(updated.amountFlatShop || prev.amountFlatShop || 0) || 0;
        const amenities = parseFloat(name === 'totalAmenitiesCharges' ? value : (prev.totalAmenitiesCharges || 0)) || 0;
        const total = land + constr + flatShop + amenities;
        updated.realizableValueAfter100 = total > 0 ? total.toFixed(2) : '';
        updated.distressForceValue = total > 0 ? (total * 0.8).toFixed(2) : '';
      }

      // Auto-copy: As per city master plan â†’ Actual locality usage
      if (name === 'addressAsPerTRF') {
        updated.actualLocalityUsage = value;
      }

      return updated;
    });
  };

  const handleFileChange = (e) => {
    const { name } = e.target;
    const file = e.target.files?.[0];
    if (file) {
      // Convert file to base64 data URL
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({ ...prev, [name]: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeletePhoto = (photoName) => {
    setFormData((prev) => ({ ...prev, [photoName]: null }));
  };


  // Extract values from formData
  const nameOfvaluationAgency = formData.nameOfvaluationAgency || '';
  const dateOfTechnicalInitiation = formData.dateOfTechnicalInitiation || '';
  const applicantsName = formData.applicantsName || '';
  const dateOfSiteVisit = formData.dateOfSiteVisit || '';
  const requestFrom = formData.requestFrom || '';
  const dateOfReportRelease = formData.dateOfReportRelease || '';
  const proposalIdApplicationNo = formData.proposalIdApplicationNo || '';
  const transactionType = formData.transactionType || '';
  const requestedFrom = formData.requestedFrom || '';
  const currentOwnerSellerName = formData.currentOwnerSellerName || '';
  const personMetAtSiteName = formData.personMetAtSiteName || '';
  const contactNoForPersonMet = formData.contactNoForPersonMet || '';
  const addressAsPerTRF = formData.addressAsPerTRF || '';
  const addressAsPerLegalDocuments = formData.addressAsPerLegalDocuments || '';
  const addressAsPerActualSite = formData.addressAsPerActualSite || '';
  const documentsProvided = formData.documentsProvided || '';
  const statusHolding = formData.statusHolding || '';
  const deliveryAgency = formData.deliveryAgency || '';
  const typeOfProperty = formData.typeOfProperty || '';
  const stateName = formData.stateName || '';
  const mainLocality = formData.mainLocality || '';
  const subLocality = formData.subLocality || '';
  const Streetonwhichpropertyislocated = formData.Streetonwhichpropertyislocated || '';
  const NearestLandmark = formData.NearestLandmark || '';
  const Pincode = formData.Pincode || '';
  const OccupationStatus = formData.OccupationStatus || '';
  const PropertyUsage = formData.PropertyUsage || '';
  const PropertyIdentifiable = formData.PropertyIdentifiable || '';
  const PropertyDemarcatedSeparatly = formData.PropertyDemarcatedSeparatly || '';
  const PropertyIdentifiedThrough = formData.PropertyIdentifiedThrough || '';
  const CityTownVillage = formData.CityTownVillage || '';
  const RoofConstruction = formData.RoofConstruction || '';
  const TypeOfStructure = formData.TypeOfStructure || '';
  const NoOfFloors = formData.NoOfFloors || '';
  const LocatedOnFloor = formData.LocatedOnFloor || '';
  const ExternalFinishing = formData.ExternalFinishing || '';
  const TypesOfFlooring = formData.TypesOfFlooring || '';
  const PresentAge = formData.PresentAge || '';
  const FuturePhysicalLife = formData.FuturePhysicalLife || '';
  const Latitude = formData.Latitude || '';
  const Longitude = formData.Longitude || '';
  const InfrastructureInArea = formData.InfrastructureInArea || '';
  const ClassOfLocality = formData.ClassOfLocality || '';
  const TypeOfRoad = formData.TypeOfRoad || '';
  const WidthOfRoad = formData.WidthOfRoad || '';
  const Propertyareaiscommunitydominatedare = formData.Propertyareaiscommunitydominatedare || '';

  const DistanceFromBusStop = formData.DistanceFromBusStop || '';
  const DistanceFromMainMarket = formData.DistanceFromMainMarket || '';
  const DistanceFromRailwayStation = formData.DistanceFromRailwayStation || '';
  const PropertyFallsUnderSeismicZone = formData.PropertyFallsUnderSeismicZone || '';
  const PropertyFallsUnderFloodZone = formData.PropertyFallsUnderFloodZone || '';
  const PropertyfallsunderfloodZone = formData.PropertyfallsunderfloodZone || '';
  const PropertyFallsUnderCycloneZone = formData.PropertyFallsUnderCycloneZone || '';
  const PropertyFallsInCRZone = formData.PropertyFallsInCRZone || '';
  const DegreeOfRiskAssociated = formData.DegreeOfRiskAssociated || '';
  const AnyRiskOfDemolition = formData.AnyRiskOfDemolition || '';
  const BoundariesMatching = formData.BoundariesMatching || '';
  const ReasonForNonMatching = formData.ReasonForNonMatching || '';
  const LegalAreaEast = formData.LegalAreaEast || '';
  const LegalAreaWest = formData.LegalAreaWest || '';
  const LegalAreaNorth = formData.LegalAreaNorth || '';
  const LegalAreaSouth = formData.LegalAreaSouth || '';
  const LegalTotalArea = formData.LegalTotalArea || '';
  const ActualAreaEast = formData.ActualAreaEast || '';
  const ActualAreaWest = formData.ActualAreaWest || '';
  const ActualAreaNorth = formData.ActualAreaNorth || '';
  const ActualAreaSouth = formData.ActualAreaSouth || '';
  const ActualTotalArea = formData.ActualTotalArea || '';
  const Floor = formData.Floor || '';
  const Accommodation = formData.Accommodation || '';
  const CarpetAreaSanctioned = formData.CarpetAreaSanctioned || '';
  const CarpetAreaSite = formData.CarpetAreaSite || '';
  const PermissibleArea = formData.PermissibleArea || '';
  const AdoptedArea = formData.AdoptedArea || '';
  const LayoutplanDetails = formData.LayoutplanDetails || '';
  const BuildingSanctionApprovedPlanDetails = formData.BuildingSanctionApprovedPlanDetails || '';
  const CommencementCertificate = formData.CommencementCertificate || '';
  const CompletionCertificate = formData.CompletionCertificate || '';
  const OtherDocuments = formData.OtherDocuments || '';
  const OwnershipDocuments = formData.OwnershipDocuments || '';
  const PropertyOwner = formData.PropertyOwner || '';
  const IfPlansNotAvailable = formData.IfPlansNotAvailable || '';
  const LandPlotArea = formData.LandPlotArea || '';
  const AdoptableBuiltUpArea = formData.AdoptableBuiltUpArea || '';
  const ConstructionCost = formData.ConstructionCost || '';
  const RecommendedRate = formData.RecommendedRate || '';
  const Totalvalue = formData.Totalvalue || '';
  const TotalConstructionValue = formData.TotalConstructionValue || '';
  const SpecialAmenities = formData.SpecialAmenities || '';
  const SpecialsAmenities = formData.SpecialsAmenities || '';
  const AdditionalCosts = formData.AdditionalCosts || '';
  const AdditionalsCost = formData.AdditionalsCost || '';
  const TotalLandValue = formData.TotalLandValue || '';
  const TotalFairMarketValue = formData.TotalFairMarketValue || '';
  const TotalFairMarketValues = formData.TotalFairMarketValues || '';
  const TotalFairMarketValuePresent = formData.TotalFairMarketValuePresent || '';
  const TotalRealizableValue = formData.TotalRealizableValue || '';
  const TotalForcedDistressedValue = formData.TotalForcedDistressedValue || '';
  const TotalForcedDistressedValuePresent = formData.TotalForcedDistressedValuePresent || '';
  const TotalForcedDistressedValuePresents = formData.TotalForcedDistressedValuePresents || '';
  const TotalForcedDistressedValuecomplete = formData.TotalForcedDistressedValuecomplete || '';


  const SBUA = formData.SBUA || '';
  const AdoptedRate = formData.AdoptedRate || '';
  const TotalValue = formData.TotalValue || '';

  const TotalForcedDistressedValuecompletes = formData.TotalForcedDistressedValuecompletes || '';
  const TotalRealizableValuePresents = formData.TotalRealizableValuePresents || '';
  const TotalRealizableValuePresent = formData.TotalRealizableValuePresent || '';

  const PercentageCompletion = formData.PercentageCompletion || '';
  const RecommendedConstructionValue = formData.RecommendedConstructionValue || '';
  const GovernmentGuidelineLand = formData.GovernmentGuidelineLand || '';
  const LandValue = formData.LandValue || '';
  const GovernmentGuidelineFlat = formData.GovernmentGuidelineFlat || '';
  const FlatValue = formData.FlatValue || '';
  const ForcedSaleValue = formData.ForcedSaleValue || '';
  const AverageRental = formData.AverageRental || '';
  const RealizableValue = formData.RealizableValue || '';
  // --- New unique fields for previously duplicated inputs ---
  const valuationDoneBeforePHF = formData.valuationDoneBeforePHF || '';
  const withinMunicipalLimitsPHF = formData.withinMunicipalLimitsPHF || '';
  const habitationInScheme = formData.habitationInScheme || '';
  const distanceFromCityCenter = formData.distanceFromCityCenter || '';
  const occupantNamePHF = formData.occupantNamePHF || '';
  const landPlotAreaPHF = formData.landPlotAreaPHF || '';
  const noOfBlocks = formData.noOfBlocks || '';
  const noOfUnits = formData.noOfUnits || '';
  const noOfLiftsPHF = formData.noOfLiftsPHF || '';
  const locatedOnFloorNoPHF = formData.locatedOnFloorNoPHF || '';
  const noOfRoomsFloorwise = formData.noOfRoomsFloorwise || '';
  const builtUpAreaPHF = formData.builtUpAreaPHF || '';
  const carpetAreaPHF = formData.carpetAreaPHF || '';
  const superCarpetAreaPHF = formData.superCarpetAreaPHF || '';
  const interiorsFinishingPHF = formData.interiorsFinishingPHF || '';
  const landPlotAreaDoc = formData.landPlotAreaDoc || '';
  const valueLandPHF = formData.valueLandPHF || '';
  const demolitionRiskPHF = formData.demolitionRiskPHF || '';
  const natureOfBuilding = formData.natureOfBuilding || '';
  const shapeOfBuilding = formData.shapeOfBuilding || '';
  const mortarType = formData.mortarType || '';
  const roofType = formData.roofType || '';
  const fireExitAvailable = formData.fireExitAvailable || '';
  const concreteGrade = formData.concreteGrade || '';
  const steelGrade = formData.steelGrade || '';
  const expansionJoinAvailable = formData.expansionJoinAvailable || '';
  const projectedPartsAvailable = formData.projectedPartsAvailable || '';
  const groundSlopMoreThan20 = formData.groundSlopMoreThan20 || '';
  const structuralSystem = formData.structuralSystem || '';
  const soilType = formData.soilType || '';
  const soilLiquefiable = formData.soilLiquefiable || '';
  const environmentExposurePHF = formData.environmentExposurePHF || '';
  const planAspectRatio = formData.planAspectRatio || '';
  const soilSlopVulnerable = formData.soilSlopVulnerable || '';
  const cycloneZoneWindSpeed = formData.cycloneZoneWindSpeed || '';
  const coastalRegulatoryZone = formData.coastalRegulatoryZone || '';
  const soilStrata = formData.soilStrata || '';
  const flooringTypePHF = formData.flooringTypePHF || '';
  const realizableValuePHF = formData.realizableValuePHF || '';
  const approxRentals = formData.approxRentals || '';
  const propertyDocumentsPHF = formData.propertyDocumentsPHF || '';
  const placePHF = formData.placePHF || '';
  const authorizedSignatory = formData.authorizedSignatory || '';
  const floorGroundArea = formData.floorGroundArea || '';
  const floorFirstArea = formData.floorFirstArea || '';
  const floorSecondArea = formData.floorSecondArea || '';
  const floorThirdArea = formData.floorThirdArea || '';
  const floorFourthArea = formData.floorFourthArea || '';
  const floorSixthArea = formData.floorSixthArea || '';
  const floorSeventhArea = formData.floorSeventhArea || '';
  const floorFlatArea = formData.floorFlatArea || '';
  const floorTotalArea = formData.floorTotalArea || '';

  // Permissible area column
  const permGroundArea = formData.permGroundArea || '';
  const permFirstArea = formData.permFirstArea || '';
  const permSecondArea = formData.permSecondArea || '';
  const permThirdArea = formData.permThirdArea || '';
  const permFourthArea = formData.permFourthArea || '';
  const permSixthArea = formData.permSixthArea || '';
  const permSeventhArea = formData.permSeventhArea || '';
  const permFlatArea = formData.permFlatArea || '';
  const permTotalArea = formData.permTotalArea || '';

  // Adopted area column
  const adoptGroundArea = formData.adoptGroundArea || '';
  const adoptFirstArea = formData.adoptFirstArea || '';
  const adoptSecondArea = formData.adoptSecondArea || '';
  const adoptThirdArea = formData.adoptThirdArea || '';
  const adoptFourthArea = formData.adoptFourthArea || '';
  const adoptSixthArea = formData.adoptSixthArea || '';
  const adoptSeventhArea = formData.adoptSeventhArea || '';
  const adoptFlatArea = formData.adoptFlatArea || '';
  const adoptTotalArea = formData.adoptTotalArea || '';

  // Excess Coverage column
  const excessGroundArea = formData.excessGroundArea || '';
  const excessFirstArea = formData.excessFirstArea || '';
  const excessSecondArea = formData.excessSecondArea || '';
  const excessThirdArea = formData.excessThirdArea || '';
  const excessFourthArea = formData.excessFourthArea || '';
  const excessSixthArea = formData.excessSixthArea || '';
  const excessSeventhArea = formData.excessSeventhArea || '';
  const excessFlatArea = formData.excessFlatArea || '';
  const excessTotalArea = formData.excessTotalArea || '';

  // Valuation table â€” Area Ã— Rate = Amount
  const areaLand = formData.areaLand || '';
  const rateLand = formData.rateLand || '';
  const amountLand = formData.amountLand || '';
  const areaConstruction = formData.areaConstruction || '';
  const rateConstruction = formData.rateConstruction || '';
  const amountConstruction = formData.amountConstruction || '';
  const areaFlatShop = formData.areaFlatShop || '';
  const rateFlatShop = formData.rateFlatShop || '';
  const amountFlatShop = formData.amountFlatShop || '';
  const totalAmenitiesCharges = formData.totalAmenitiesCharges || '';
  const realizableValueAfter100 = formData.realizableValueAfter100 || '';
  const distressForceValue = formData.distressForceValue || '';

  const remark1 = formData.remark1 || '';
  const remark2 = formData.remark2 || '';
  const remark3 = formData.remark3 || '';
  const remark4 = formData.remark4 || '';
  const remark5 = formData.remark5 || '';

  return (
    <div className={styles.container}>
      {/* Quick Access Navbar */}
      <nav className={quickStyles.quickAccessNav}>
        <h3 className={quickStyles.navTitle}>Quick Access Tools</h3>
        <div className={quickStyles.quickAccessButtons}>
          <a href="https://mail.google.com" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.gmail}`} title="Open Gmail">
            <span className={quickStyles.btnIcon}>✉</span>
            <span>Gmail</span>
          </a>
          <a href="https://web.whatsapp.com" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.whatsapp}`} title="Open WhatsApp">
            <span className={quickStyles.btnIcon}>💬</span>
            <span>WhatsApp</span>
          </a>
          <a href="https://www.google.com/maps" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.maps}`} title="Open Google Maps">
            <span className={quickStyles.btnIcon}>📍</span>
            <span>Maps</span>
          </a>
          <a href="https://chat.openai.com" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.chatgpt}`} title="Open ChatGPT">
            <span className={quickStyles.btnIcon}>🤖</span>
            <span>ChatGPT</span>
          </a>
          <a href="https://eASR.igrmaharashtra.gov.in/" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.esar}`} title="Maharashtra eSAR Rates">
            <span className={quickStyles.btnIcon}>₹</span>
            <span>eSAR Rates</span>
          </a>
          <a href="https://maharera.maharashtra.gov.in" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.maharera}`} title="MahaRERA Search Project">
            <span className={quickStyles.btnIcon}>🏗</span>
            <span>MahaRERA</span>
          </a>
          <button type="button" onClick={() => setShowCalculator(!showCalculator)} className={`${quickStyles.quickAccessBtn} ${quickStyles.calculator}`} title="Stage Calculator">
            <span className={quickStyles.btnIcon}>🧮</span>
            <span>Stage Calculator</span>
          </button>
        </div>
      </nav>

      {/* Stage Calculator Modal */}
      {showCalculator && (
        <div className={quickStyles.calculatorModal}>
          <div className={quickStyles.calculatorModalContent}>
            <button className={quickStyles.closeCalculator} onClick={() => setShowCalculator(false)} type="button">
              ✕
            </button>
            <StageCalculater />
          </div>
        </div>
      )}

      {/* Debug Info */}
      {Object.keys(formData).length === 0 && (
        <div style={{
          backgroundColor: '#fff3cd',
          border: '2px solid #ffc107',
          padding: '20px',
          margin: '20px 0',
          borderRadius: '8px',
          color: '#856404'
        }}>
          <h2 style={{ margin: '0 0 10px 0', color: '#856404' }}> ⚠️ No Form Data Received</h2>
          <p style={{ margin: '5px 0', color: '#856404' }}>
            The form was submitted without any data. Please go back and fill out the form before submitting.
          </p>
          <p style={{ margin: '5px 0', fontSize: '14px', color: '#856404' }}>
            Debug: formData has {Object.keys(formData).length} fields
          </p>
        </div>
      )}

      <div className={styles.downloadSection}>
        <button
          onClick={handleSaveReport}
          disabled={isSaving}
          className={styles.saveBtn}
          style={{
            marginRight: '10px',
            backgroundColor: '#28a745',
            color: 'white',
            padding: '12px 24px',
            border: 'none',
            borderRadius: '6px',
            fontSize: '16px',
            fontWeight: '600',
            cursor: isSaving ? 'not-allowed' : 'pointer',
            opacity: isSaving ? 0.6 : 1
          }}
        >
          {isSaving ? 'Saving...' : savedReportId ? 'Update Report' : 'Save Final Report Draft'}
        </button>
        <button
          onClick={handleDownloadPdf}
          disabled={isDownloadingPdf}
          className={styles.downloadBtn}
        >
          {isDownloadingPdf ? 'Generating PDF...' : 'Download PDF'}
        </button>
      </div>
      <div
        ref={reportRef}
        data-pdf-root="ausmallfinance"
        style={{
          position: 'relative',
          ...(formData.firmBackgroundLogo && {
            backgroundImage: `url(${formData.firmBackgroundLogo})`,
            backgroundPosition: 'center center',
            backgroundRepeat: 'no-repeat',
            backgroundSize: '50%',
            backgroundAttachment: 'fixed'
          })
        }}
      >
        {formData.firmBackgroundLogo && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            zIndex: 0,
            pointerEvents: 'none',
            overflow: 'hidden',
            backgroundImage: `url(${formData.firmBackgroundLogo})`,
            backgroundPosition: 'center center',
            backgroundRepeat: 'no-repeat',
            backgroundSize: '50%',
            opacity: 0.15,
            filter: 'blur(3px)'
          }} />
        )}
        <table>
          <caption style={{
            backgroundColor: 'white',
            padding: '0',
            border: '1px'
          }}>
            {/* Double Border Frame - Outer */}
            <div style={{
              border: '2px solid black',
              padding: '8px',
              backgroundColor: 'white'
            }}>
              {/* Double Border Frame - Inner */}
              <div style={{
                border: '4px solid #1a1a2e',
                borderRadius: '0px',
                overflow: 'hidden',
                backgroundColor: 'white',
                boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
              }}>
                {/* Top accent bar */}
                <div style={{
                  background: 'linear-gradient(90deg, #1a1a2e 0%, #16213e 40%, #e94560 100%)',
                  height: '8px',
                  width: '100%'
                }} />

                {/* Main header body */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '18px 28px',
                  background: 'linear-gradient(135deg, #ffffff 0%, #f0f4ff 100%)',
                  gap: '20px'
                }}>
                 

                  {/* Center: Company name */}
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{
                      fontSize: '52px',
                      fontWeight: '900',
                      color: '#1a1a2e',
                      letterSpacing: '4px',
                      fontFamily: 'Georgia, serif',
                      textTransform: 'uppercase',
                      lineHeight: 1.1
                    }}>SHRIKRISHNA</div>
                    <div style={{
                      fontSize: '32px',
                      fontWeight: '400',
                      color: '#e94560',
                      letterSpacing: '6px',
                      fontFamily: 'Georgia, serif',
                      textTransform: 'uppercase',
                      marginTop: '4px'
                    }}>CONSULTANCY</div>
                    {/* Divider */}
                    <div style={{
                      width: '80%',
                      height: '2px',
                      background: 'linear-gradient(90deg, transparent, #e94560, transparent)',
                      margin: '10px auto'
                    }} />
                    <div style={{ fontSize: '17px', color: '#444', lineHeight: 1.7, fontFamily: 'Arial, sans-serif' }}>
                      <div style={{ fontWeight: '600', color: '#1a1a2e', fontSize: '17px' }}>ENGG. PANKAJ SUDAM BAGUL B.E. CIVIL</div>
                      <div>REG.NO. NSK/CCT/34AB/PSB/337/42/CT-|/2020-2021</div>
                      <div>Email: SHRIKRISHNACONSULTANCY210@GMAIL.COM</div>
                      <div>MB.NO. 9730566537 / 7276113770</div>
                    </div>
                  </div>
                </div>


                {/* Bottom accent bar */}
                <div style={{
                  background: 'linear-gradient(90deg, #e94560 0%, #16213e 60%, #1a1a2e 100%)',
                  height: '5px',
                  width: '100%'
                }} />
              </div>
            </div>
          </caption>
          <tr>
            <th colSpan={3}><label for='branchNameId'>Branch name :</label></th>
            <th colSpan="3"><input type='text' name='branchNameId' id='branchNameId' value={formData.branchNameId ?? ''} onChange={handleChange}></input></th>
            <th colSpan={3} ><label for='requestFrom'>Code :</label></th>
            <th colSpan="3"><input type='text' name='requestFrom' id='requestFrom' value={requestFrom} onChange={handleChange}></input></th>
            <th colSpan={3}><label for='transactionType'>Transaction type :</label></th>

            <th colSpan="3"><input type='text' name='transactionType' id='transactionType' value={transactionType} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr><th colSpan={4}> <label for="nameOfvaluationAgency">Name of valuer :</label></th>
            <th colSpan="5"><input list="Name of valuation Agency" name='nameOfvaluationAgency' id='nameOfvaluationAgency' value={nameOfvaluationAgency} onChange={handleChange} />
              <datalist id="Name of valuation Agency">
                <option value="VASTUVISHWA , PANKAJ SUDAM BAGUL">VASTUVISHWA , PANKAJ SUDAM BAGUL</option>
                <option value="VASTUVISHWA , PANKAJ SUDAM BAGUL">VASTUVISHWA , PANKAJ SUDAM BAGUL</option>
              </datalist> </th>

            <th colSpan={4}><label for='dateOfSiteVisit'>Date of Site Visit :</label></th>
            <th colSpan="5"><input type='text' name='dateOfSiteVisit' id='dateOfSiteVisit' value={dateOfSiteVisit} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th colSpan={4} ><label for='proposalIdApplicationNo'>Capital India Case Ref. No :</label></th>
            <th colSpan="5"><input type='text' name='proposalIdApplicationNo' id='proposalIdApplicationNo' value={proposalIdApplicationNo} onChange={handleChange}></input></th>
            <th colSpan={4}><label for='dateOfReportRelease'>Date of Report  :</label></th>
            <th colSpan="5"><input type='text' name='dateOfReportRelease' id='dateOfReportRelease' value={dateOfReportRelease} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th colSpan={4}><label for='personMetAtSiteName'>Contacted Person for property  :</label></th>
            <th colSpan="5"><input type='text' name='personMetAtSiteName' id='personMetAtSiteName' value={personMetAtSiteName} onChange={handleChange}></input><br></br></th>

            <th colSpan={4}><label for='contactNoForPersonMet'>Contact No for person met :</label></th>
            <th colSpan="5"><input type='number' name='contactNoForPersonMet' id='contactNoForPersonMet' value={contactNoForPersonMet} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th colSpan="18"><name>BASIC PROPERTY INFORMATION (Photographs as per Annexure I) :</name></th>
          </tr>
          <tr>
            <th ><label for='1'>1 :</label></th>
            <th colSpan={4} ><label for='applicantsName'>Applicant/s Name/s :</label></th>
            <th colSpan="13"><input type='text' name='applicantsName' id='applicantsName' value={applicantsName} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th><label for='2'>2 :</label></th>
            <th colSpan={4}><label for='TypeofProperty'>Type of Property :                                                         </label></th>
            <th colSpan="4"><input list="TypeofProperty" name='typeOfProperty' id='typeOfProperty' value={typeOfProperty} onChange={handleChange} />
              <datalist id='TypeofProperty'>
                <option value="Flat"></option>
                <option value="Bungalow"></option>
                <option value="Row House"></option>
                <option value="Duplex"></option>
                <option value="Shop"></option>
                <option value="Godown"></option>
                <option value="Office"></option>
                <option value="Industrial"></option>
                <option value="Plot"></option>
                <option value="Under-Construction"></option>
              </datalist></th>

            <th colSpan={4}><label for='Society / Colony Name'>Society / Colony Name:</label></th>
            <th colSpan="5"><input type='text' name='deliveryAgency' id='deliveryAgency' value={deliveryAgency} onChange={handleChange}></input><br></br></th>
          </tr>


          <tr>
            <th><label for='3'>3 :</label></th>

            <th colSpan={4}><label for='currentOwnerSellerName'>Property Owner Name (As per deed) :</label></th>
            <th colSpan="13"><input type='text' name='currentOwnerSellerName' id='currentOwnerSellerName' value={currentOwnerSellerName} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th><label for='4'>4 :</label></th>
            <th colSpan={4}><label for='TypeofProperty'>Type of property (As per Doc):                                                         </label></th>
            <th colSpan="4"><input list="Type of property (As per Doc)" name='Type of property (As per Doc)' id='typeOfProperty' value={typeOfProperty} onChange={handleChange} />
              <datalist id='TypeofProperty'>
                <option value="Flat"></option>
                <option value="Bungalow"></option>
                <option value="Row House"></option>
                <option value="Duplex"></option>
                <option value="Shop"></option>
                <option value="Godown"></option>
                <option value="Office"></option>
                <option value="Industrial"></option>
                <option value="Plot"></option>
                <option value="Under-Construction"></option>
              </datalist></th>



            <th colSpan={4}><label htmlFor="PropertyUsage">Property Usage :</label></th>
            <th colSpan="5">
              <input list="PropertyUsageList" name='PropertyUsage' id='PropertyUsage' value={PropertyUsage} onChange={handleChange} />
              <datalist id="PropertyUsageList">
                <option value="Residential">Residential</option>
                <option value="Shop">Shop</option>
                <option value="Gowdown">Gowdown</option>
                <option value="Office">Office</option>
                <option value="Industrial">Industrial</option>
                <option value="Plot">Plot</option>
                <option value="Commercial">Commercial</option>
              </datalist>
            </th>
          </tr>

          <tr>
            <th><label for='5'>5 :</label></th>
            <th colSpan={4}><label for='As per city master plan, if applicableF'>As per city master plan, if applicable :</label></th>
            <th colSpan="4"><input type='text' name='addressAsPerTRF' id='As per city master plan, if applicable' value={addressAsPerTRF} onChange={handleChange}></input><br></br></th>

            <th colSpan={4} ><label for='actualLocalityUsage'>Actual locality usage :</label></th>
            <th colSpan="5"><input type='text' name='actualLocalityUsage' id='actualLocalityUsage' value={formData.actualLocalityUsage ?? addressAsPerTRF} onChange={handleChange}></input><br></br></th>

          </tr>
          <tr>
            <th><label for='6'>6 :</label></th>
            <th colSpan={7}><label for='addressAsPerActualSite'>Address as per actual at site :</label></th>
            <th colSpan="10"><input type='text' name='addressAsPerActualSite' id='addressAsPerActualSite' value={addressAsPerActualSite} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th><label for='6'>6 :</label></th>
            <th colSpan={7}> <label for='addressAsPerLegalDocuments'>Address as per Legal documenst :</label></th>
            <th colSpan="10"> <input type='text' name='addressAsPerLegalDocuments' id='addressAsPerLegalDocuments' value={addressAsPerLegalDocuments} onChange={handleChange}></input><br></br></th>

          </tr>
          <tr>
            <th><label for='7'>7 :</label></th>
            <th colSpan="7"> <label for='valuationDoneBeforePHF'>Has the valuator done valuation of this property before this? If yes, when, for whom? :</label></th>
            <th colSpan="10"> <input type='text' name='valuationDoneBeforePHF' id='valuationDoneBeforePHF' value={valuationDoneBeforePHF} onChange={handleChange}></input><br></br></th>
          </tr>
         
            <th colSpan="18"><name>SURROUNDING & LOCALITY DETAILS :</name></th>
          


          <tr>
            <th rowSpan={5}><label for='8'>8 :</label></th>
            <th rowSpan={5} colSpan={2}><label for='Location'>Location :</label></th>
            <th colSpan="5"> <label for='withinMunicipalLimitsPHF'>Is the property within Municipal Limits / GP limit :</label></th>
            <th colSpan="10"> <input type='text' name='withinMunicipalLimitsPHF' id='withinMunicipalLimitsPHF' value={withinMunicipalLimitsPHF} onChange={handleChange}></input><br></br></th>

          </tr>
          <tr>
            
            <th colSpan={5}><label for="ClassofLocality">Class of Locality :</label></th>
            <th colSpan="10"><input list="Class of Locality" name='ClassOfLocality' id='ClassOfLocality' value={ClassOfLocality} onChange={handleChange} />
              <datalist id="Class of Locality">
                <option value="High-end Class"></option>
                <option value="Upper-Mid-end Class"></option>
                <option value="Mid-end Class"></option>
                <option value="Lower Class"></option>
              </datalist><br></br></th>
          </tr>
         
          <tr>
            <th colSpan={5}><label for="Infrastructureinthearea">Site is (Dev, Under Dev):</label></th>
            <th colSpan="10"><input list="Infrastructure in the area" name='InfrastructureInArea' id='InfrastructureInthearea' value={InfrastructureInArea} onChange={handleChange} />
              <datalist id="Infrastructure in the area">
                <option value="Developed"></option>
                <option value="Fair"></option>
                <option value="Good"></option>
                <option value="Very Good"></option>
                <option value="Under Developed"></option>
              </datalist></th>
          </tr>
          
          <tr>
            
            <th colSpan={5}><label htmlFor='Proximity to civic amenities / public transport'>Proximity to civic amenities / public transport:</label></th>
            <th colSpan="10"><input type='text' name='Proximity to civic amenities / public transport' id='Proximity to civic amenities / public transport' value={DistanceFromBusStop} onChange={handleChange}></input><br></br></th>

          </tr>
             </table>
          <table className={styles.reportTable} style={{ marginTop: '10px' }}>

            <th rowSpan={4}><label for='8'>8 :</label></th>
            <th rowSpan={4} colSpan={2}><label for='Location'>Location :</label></th>
           <tr>
          <th  colSpan={5}><label for='name'>Railway Station / Airport :</label></th>
            <th colSpan="10"><input type='text' name='DistanceFromRailwayStation' id='DistanceFromRailwayStation' value={DistanceFromRailwayStation} onChange={handleChange}></input></th></tr>
          <tr>
            <th colSpan={5}><label htmlFor='DistanceFromBusStop'>Distance from Bus Stop(KM) :</label></th>
            <th colSpan="10"><input type='text' name='DistanceFromBusStop' id='DistanceFromBusStop' value={DistanceFromBusStop} onChange={handleChange}></input><br></br></th>
          </tr>


          <tr>
            <th colSpan={5}><label htmlFor='habitationInScheme'>Habitation in scheme %:</label></th>
            <th colSpan="10"><input type='text' name='habitationInScheme' id='habitationInScheme' value={habitationInScheme} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th ><label for='9'>9 :</label></th>
            <th colSpan={4}><label for='NearestLandmark'>Nearest Landmark :</label></th>
            <th colSpan="13"><input type='text' name='NearestLandmark' id='NearestLandmark' value={NearestLandmark} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th><label for='10'>10 :</label></th>
            <th colSpan={4}><label for='name'>Latitude :</label></th>
            <th colSpan="4"><input type='text' name='Latitude' id='Latitude' value={Latitude} onChange={handleChange}></input></th>

            <th colSpan={4}><label for='name'>Longitude :</label></th>
            <th colSpan="5"><input type='text' name='Longitude' id='Longitude' value={Longitude} onChange={handleChange}></input><br></br></th></tr>


          <tr>
            <th ><label for='11'>11 :</label></th>
            <th colSpan={4}><label for='distanceFromCityCenter'>Distance from City Center:</label></th>
            <th colSpan="13"><input type='text' name='distanceFromCityCenter' id='distanceFromCityCenter' value={distanceFromCityCenter} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th ><label for='12'>12 :</label></th>

            <th colSpan={4}><label for="TypeofRoad">Condition and width of approach road :</label></th>
            <th colSpan="13"><input list="Type of Road" name='TypeOfRoad' id='TypeOfRoad' value={TypeOfRoad} onChange={handleChange} />
              <datalist id="Type of Road">
                <option value="Concrete"></option>
                <option value="Tar"></option>
                <option value="WBM"></option>
                <option value="Pandhan Road"></option>
              </datalist></th>
          </tr>

          <tr>

            <th colSpan="18"><name>SURROUNDING & LOCALITY DETAILS :</name></th>
          </tr>

          <tr>
            <th rowSpan={3}><label for='13'>13 :</label></th>
            <th rowSpan={3} colSpan={3}><label for='Occupant'>Occupant :</label></th>

            <th colSpan={3}><label for='OccupationStatus'>Occupation Status :</label></th>
            <th colSpan="11"><input list="Occupation Status" name='OccupationStatus' id='OccupationStatus' value={OccupationStatus} onChange={handleChange} />
              <datalist id='Occupation Status'>
                <option value='Fully'></option>
                <option value='Partly'></option>
                <option value='Vacant'></option>
                <option value='Under-Construction'></option>
              </datalist></th>
          </tr>
          <tr>
            <th colSpan={3}><label for='occupantNamePHF'>Name of Occupant :</label></th>
            <th colSpan="11"><input type='text' name='occupantNamePHF' id='occupantNamePHF' value={occupantNamePHF} onChange={handleChange}></input></th></tr>

          <tr><th colSpan={3}><label for='Pincode'>Relation with applicant :</label></th>
            <th colSpan="11"><input type='number' name='Pincode' id='Pincode' value={Pincode} onChange={handleChange}></input></th>
          </tr>



          <tr>
            <th rowSpan={8}><label for='14'>14 :</label></th>
            <th rowSpan={8} colSpan={3}><label for='Building details'>Building details :</label></th>



            <th colSpan={3}><label htmlFor='PropertyDemarcatedSeparatly'>Property Demarcated  :</label></th>
            <th colSpan="11">
              <input list="PropertyDemarcatedSeparatlyList" name='PropertyDemarcatedSeparatly' id='PropertyDemarcatedSeparatly' value={PropertyDemarcatedSeparatly} onChange={handleChange} />
              <datalist id="PropertyDemarcatedSeparatlyList">
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </datalist>
            </th>
          </tr>

          <tr>
            <th colSpan={3}><label for='PropertyIdentifiedThrough'>Property Identified through :</label></th>
            <th colSpan="11"><input list='Property Identified Through' name='PropertyIdentifiedThrough' id='PropertyIdentifiedThrough' value={PropertyIdentifiedThrough} onChange={handleChange} />
              <datalist id='Property Identified Through'>
                <option value='Person met at Site'></option>
              </datalist></th>
          </tr>

          <tr>
            <th colSpan={3}><label for="Type of Structure">Type of Structure :</label></th>
            <th colSpan="11"><input list="Type of Structure" name='TypeOfStructure' id='TypeOfStructure' value={TypeOfStructure} onChange={handleChange} />
              <datalist id="Type of Structure">
                <option value="RCC"></option>
                <option value="Load Bearing"></option>
                <option value="Steel Structure with bricks wall And AC Sheet roofing"></option>
              </datalist><br></br></th>
          </tr>
        
          <tr>
             
            <th colSpan={3}><label htmlFor='landPlotAreaPHF'>Land / Plot Area :</label></th>
            <th colSpan="11"><input type='number' name='landPlotAreaPHF' id='landPlotAreaPHF' value={landPlotAreaPHF} onChange={handleChange}></input></th>
          </tr>
           <tr>
          

          <th colSpan={3}><label for='noOfBlocks'>No of Blocks :</label></th>
          <th colSpan="11"><input type='text' name='noOfBlocks' id='noOfBlocks' value={noOfBlocks} onChange={handleChange}></input><br></br></th></tr>
             
          <tr>
           
            <th colSpan={3}><label for='noOfUnits'>No of Units :</label></th>
            <th colSpan="11"><input type='text' name='noOfUnits' id='noOfUnits' value={noOfUnits} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th colSpan={3}><label htmlFor="NoOfFloors">No. of Floors :</label></th>
            <th colSpan="11">
              <input list='NoOfFloors' name='NoOfFloors' id='NoOfFloors' value={NoOfFloors} onChange={handleChange} />
              <datalist id="NoOfFloors">
                <option value="Ground + one">Ground + one</option>
                <option value="Ground + two">Ground + two</option>
                <option value="Ground + Three">Ground + Three</option>

              </datalist></th>
          </tr>

          <tr>

            <th colSpan={3}><label for='noOfLiftsPHF'>No. of Lifts :</label></th>
            <th colSpan="11"><input type='text' name='noOfLiftsPHF' id='noOfLiftsPHF' value={noOfLiftsPHF} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th rowSpan={5}><label for='15'>15:</label></th>
            <th rowSpan={5} colSpan={3}><label for='Unit details'>Unit details :</label></th>  

          <th colSpan={3}><label for='locatedOnFloorNoPHF'>Located on Floor No. :</label></th>
          <th colSpan="11"><input type='text' name='locatedOnFloorNoPHF' id='locatedOnFloorNoPHF' value={locatedOnFloorNoPHF} onChange={handleChange}></input><br></br></th></tr>
         
          <tr>
            <th colSpan={3}><label for='noOfRoomsFloorwise'>No. of room (floorwise) :</label></th>
            <th colSpan="11"><input type='text' name='noOfRoomsFloorwise' id='noOfRoomsFloorwise' value={noOfRoomsFloorwise} onChange={handleChange}></input><br></br></th></tr>
           


            <tr>
            <th colSpan={3}><label for='builtUpAreaPHF'>Built up area :</label></th>
            <th colSpan="11"><input type='text' name='builtUpAreaPHF' id='builtUpAreaPHF' value={builtUpAreaPHF} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th colSpan={3}><label for='carpetAreaPHF'>Carpet area:</label></th>
            <th colSpan="11"><input type='text' name='carpetAreaPHF' id='carpetAreaPHF' value={carpetAreaPHF} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={3}><label for='superCarpetAreaPHF'> Super Carpet area:</label></th>
            <th colSpan="11"><input type='text' name='superCarpetAreaPHF' id='superCarpetAreaPHF' value={superCarpetAreaPHF} onChange={handleChange}></input><br></br></th>
          </tr>
           </table>
          <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          <tr>
            <th ><label for='16'>16:</label></th>
            <th colSpan={3} ><label for='Quality of const. (Good / Avg. / Bad)'>Quality of const. (Good / Avg. / Bad) :</label></th>

            <th colSpan={3}><label htmlFor="ExternalFinishing">External Finishing :</label></th>
            <th colSpan="4">
              <input list="ExternalFinishingList" name='ExternalFinishing' id='ExternalFinishing' value={ExternalFinishing} onChange={handleChange} />
              <datalist id="ExternalFinishingList">
                <option value="Average">Average</option>
                <option value="Fair">Fair</option>
                <option value="Good">Good</option>
                <option value="Very Good">Very Good</option>
                <option value="Under-Construction">Under-Construction</option>
              </datalist>
            </th>

            <th colSpan={3}><label htmlFor="interiorsFinishingPHF">Interiors :</label></th>
            <th colSpan="4">
              <input list="InteriorsFinishingPHFList" name='interiorsFinishingPHF' id='interiorsFinishingPHF' value={interiorsFinishingPHF} onChange={handleChange} />
              <datalist id="InteriorsFinishingPHFList">
                <option value="Average">Average</option>
                <option value="Fair">Fair</option>
                <option value="Good">Good</option>
                <option value="Very Good">Very Good</option>
                <option value="Under-Construction">Under-Construction</option>
              </datalist>
            </th>
          </tr>

          <tr>
            <th ><label for='17'>17:</label></th>
            <th colSpan={4}><label htmlFor='PresentAge'>Present Age of the property in yrs :</label></th>
            <th colSpan="4"><input type='number' name='PresentAge' id='PresentAge' value={PresentAge} onChange={handleChange}></input></th>

            <th colSpan={4}><label htmlFor='FuturePhysicalLife'>Residual life :</label></th>
            <th colSpan="5"><input type='number' name='FuturePhysicalLife' id='FuturePhysicalLife' value={FuturePhysicalLife} onChange={handleChange}></input><br></br></th></tr>


          <tr>

            <th colSpan="18"><name>SANCTION PLAN APPROVAL & OTHER DOCUMENTS DETAILS :</name></th>
          </tr>

          <tr>

            <th rowSpan={1}><label for='18'>18:</label></th>
            <td  colSpan={4}> <label htmlFor='LayoutplanDetails'>Sanctioned plans / approval no :</label></td>
            <td colSpan="13"><input type='text' name='LayoutplanDetails' id='LayoutplanDetails' value={LayoutplanDetails} onChange={handleChange}></input><br></br></td>
          </tr>

          <tr>
            <th rowSpan={1}><label for='19'>19:</label></th>

            <td colSpan={4}><label htmlFor='OwnershipDocuments'>Ownership Documents :</label></td>
            <td colSpan="13"><input type='text' name='OwnershipDocuments' id='OwnershipDocuments' value={OwnershipDocuments} onChange={handleChange}></input><br></br></td>

          </tr>
          <tr>
            <th rowSpan={1}><label for='20'>20:</label></th>
            <th colSpan={4}><label for='propertyDocumentsPHF'>Property documents :</label></th>
            <th colSpan="13"><input type='text' name='propertyDocumentsPHF' id='propertyDocumentsPHF' value={propertyDocumentsPHF} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th rowSpan={5}><label for='21'>21:</label></th>
            <th colSpan={3}><name>Setbacks :</name></th>
            <th colSpan={3}><name>As per plan / Bye laws</name></th>
            <th colSpan={3}><name>Actual at site</name></th>
            <th colSpan={4}><name>Deviation</name></th>
            <th colSpan={4}><name>Remarks, if any</name></th>
          </tr>
          <tr>
            <th colSpan={3}><name>Front : </name></th>
            <th colSpan={3} ><input for='Front' type="text" placeholder='' id='Front' className={styles.input} /></th>
            <td colSpan={3}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3}><name>Side1 (Left) : </name></th>
            <th colSpan={3} ><input for='Side1 (Left)' type="text" placeholder='' id='Side1 (Left)' className={styles.input} /></th>
            <td colSpan={3} > <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3}><name>Side2 (Right): </name></th>
            <th colSpan={3} ><input for='Side2 (Right))' type="text" placeholder='' id='Side2 (Right)' className={styles.input} /></th>
            <td colSpan={3} > <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3}><name>Rear: </name></th>
            <th colSpan={3} ><input for='Rear' type="text" placeholder='' id='Rear' className={styles.input} /></th>
            <td colSpan={3}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4} ><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>

           
          
          <tr>
            <th rowSpan={1}><label for='22'>22:</label></th>
            <th colSpan="17"><name>Floor wise area (In Sqft) :</name></th>
          </tr>
          <tr>
            <th colSpan={3}><name>Floors :</name></th>
            <th colSpan={3}><name>Actual Built Up (Sq Ft)</name></th>
            <th colSpan={3}><name>Permissible area / Sanctioned area (Sq Ft)</name></th>
            <th colSpan={3}><name>Adopted area (Sq Ft)</name></th>
            <th colSpan={3}><name>Excess Coverage (Sq Ft) : </name></th>
            <th colSpan={3}><name>Excess (%): </name></th>
          </tr>
          <tr>
            <th colSpan={3}><name>Ground floor : </name></th>
            <th colSpan={3}><input type="text" name='floorGroundArea' value={floorGroundArea} onChange={handleChange} className={styles.input} /></th>
            <td colSpan={3}><input type="text" name='permGroundArea' value={permGroundArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan={3}><input type="text" name='adoptGroundArea' value={adoptGroundArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" name='excessGroundArea' value={excessGroundArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3}><name>First floor : </name></th>
            <th colSpan={3}><input type="text" name='floorFirstArea' value={floorFirstArea} onChange={handleChange} className={styles.input} /></th>
            <td colSpan={3}><input type="text" name='permFirstArea' value={permFirstArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan={3}><input type="text" name='adoptFirstArea' value={adoptFirstArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" name='excessFirstArea' value={excessFirstArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3}><name>Second floor : </name></th>
            <th colSpan={3}><input type="text" name='floorSecondArea' value={floorSecondArea} onChange={handleChange} className={styles.input} /></th>
            <td colSpan={3}><input type="text" name='permSecondArea' value={permSecondArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan={3}><input type="text" name='adoptSecondArea' value={adoptSecondArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" name='excessSecondArea' value={excessSecondArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3}><name>Third floor : </name></th>
            <th colSpan={3}><input type="text" name='floorThirdArea' value={floorThirdArea} onChange={handleChange} className={styles.input} /></th>
            <td colSpan={3}><input type="text" name='permThirdArea' value={permThirdArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan={3}><input type="text" name='adoptThirdArea' value={adoptThirdArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" name='excessThirdArea' value={excessThirdArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3}><name>Fourth floor : </name></th>
            <th colSpan={3}><input type="text" name='floorFourthArea' value={floorFourthArea} onChange={handleChange} className={styles.input} /></th>
            <td colSpan={3}><input type="text" name='permFourthArea' value={permFourthArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan={3}><input type="text" name='adoptFourthArea' value={adoptFourthArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" name='excessFourthArea' value={excessFourthArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3}><name>Sixth floor : </name></th>
            <th colSpan={3}><input type="text" name='floorSixthArea' value={floorSixthArea} onChange={handleChange} className={styles.input} /></th>
            <td colSpan={3}><input type="text" name='permSixthArea' value={permSixthArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan={3}><input type="text" name='adoptSixthArea' value={adoptSixthArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" name='excessSixthArea' value={excessSixthArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
           
          <tr>
            <th colSpan={3}><name>Seventh floor : </name></th>
            <th colSpan={3}><input type="text" name='floorSeventhArea' value={floorSeventhArea} onChange={handleChange} className={styles.input} /></th>
            <td colSpan={3}><input type="text" name='permSeventhArea' value={permSeventhArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan={3}><input type="text" name='adoptSeventhArea' value={adoptSeventhArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" name='excessSeventhArea' value={excessSeventhArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3}><name>Flat Area: </name></th>
            <th colSpan={3}><input type="text" name='floorFlatArea' value={floorFlatArea} onChange={handleChange} className={styles.input} /></th>
            <td colSpan={3}><input type="text" name='permFlatArea' value={permFlatArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan={3}><input type="text" name='adoptFlatArea' value={adoptFlatArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" name='excessFlatArea' value={excessFlatArea} onChange={handleChange} className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3}><name> Total Area : </name></th>
            <th colSpan={3}><input type="text" value={floorTotalArea} readOnly className={styles.input} style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }} /></th>
            <td colSpan={3}><input type="text" value={permTotalArea} readOnly className={styles.input} style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }} /></td>
            <td colSpan={3}><input type="text" value={adoptTotalArea} readOnly className={styles.input} style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }} /></td>
            <td colSpan='3'><input type="text" value={excessTotalArea} readOnly className={styles.input} style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
         

          <tr>
            <th colSpan="18"><name>VALUATION OF THE SUBJECT PROPERTY (Photographs as per Annexure I) :</name></th>
          </tr>
          <tr>
            <th colSpan="18"><name>(A) Description of Constructed Area and Rates :</name></th>
          </tr>
          <tr>
            <th rowSpan={6}><label for='23'>23:</label></th>
          </tr>
          <tr>
            <th colSpan={4}><name>Description :</name></th>
            <th colSpan={4}><name>Area</name></th>
            <th colSpan={4}><name>Rate</name></th>
            <th colSpan={5}><name>Amount (In Rs.)</name></th>
          </tr>
          <tr>
            <th colSpan={4}><name> Land (Sq yd) : </name></th>
            <th colSpan={4}><input type="text" name='areaLand' value={areaLand} onChange={handleChange} className={styles.input} /></th>
            <td colSpan={4}><input type="text" name='rateLand' value={rateLand} onChange={handleChange} className={styles.input} /></td>
            <td colSpan={5}><input type="text" name='amountLand' value={amountLand} readOnly className={styles.input} style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }} /></td>
          </tr>
          <tr>
            <th colSpan={4}><name> Construction (Sq Ft): </name></th>
            <th colSpan={4}><input type="text" name='areaConstruction' value={areaConstruction} onChange={handleChange} className={styles.input} /></th>
            <td colSpan={4}><input type="text" name='rateConstruction' value={rateConstruction} onChange={handleChange} className={styles.input} /></td>
            <td colSpan={5}><input type="text" name='amountConstruction' value={amountConstruction} readOnly className={styles.input} style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }} /></td>
          </tr>
          <tr>
            <th colSpan={4}><name> Flat/ SHOP : </name></th>
            <th colSpan={4}><input type="text" name='areaFlatShop' value={areaFlatShop} onChange={handleChange} className={styles.input} /></th>
            <td colSpan={4}><input type="text" name='rateFlatShop' value={rateFlatShop} onChange={handleChange} className={styles.input} /></td>
            <td colSpan={5}><input type="text" name='amountFlatShop' value={amountFlatShop} readOnly className={styles.input} style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }} /></td>
          </tr>



          <tr><th colSpan={4}><label for='name'>Stage of construction :</label></th>
            <th colSpan="4"> <input type='text' name='PercentageCompletion' id='PercentageCompletion' value={PercentageCompletion} onChange={handleChange}></input></th>
            <th colSpan={4}><label for='name'>Recommended Construction Stage  :</label></th>
            <th colSpan="5"><input type='text' name='RecommendedConstructionValue' id='RecommendedConstructionValue' value={RecommendedConstructionValue} onChange={handleChange}></input><br></br></th></tr>
           
            </table>
          <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          <tr>
            <th rowSpan={4}><label for='24'>24:</label></th>

            <th colSpan="17"><name>(B) Value of Extra Amenities if applicable :</name></th>
          </tr>
          <tr>
            <th colSpan={4}><name>IDC / PLC / Power Backup:</name></th>
            <th colSpan={4}><name>PLC</name></th>
            <th colSpan={4}><name>Car Parking</name></th>
            <th colSpan={5}><name>Others</name></th>
          </tr>
          <tr>
            <td colSpan={4}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4} ><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5} ><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={5}><label for='name'>Total Amenities charges  :</label></th>
            <th colSpan="12"><input type='text' name='totalAmenitiesCharges' id='totalAmenitiesCharges' value={totalAmenitiesCharges} onChange={handleChange}></input><br></br></th>
          </tr>
          
          <tr>

            <th rowSpan={3}><label for='A+B'>A+B:</label></th>
            <th colSpan={5}><label for='realizableValuePHF'>Realizable Value of Property at present stage :</label></th>
            <th colSpan="12"><input type='text' name='realizableValuePHF' id='realizableValuePHF' value={realizableValuePHF} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={5}><label for='name'>Realizable Value of Property After 100%   :</label></th>
            <th colSpan="12"><input type='text' name='realizableValueAfter100' id='realizableValueAfter100' value={realizableValueAfter100} readOnly className={styles.input} style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }}></input><br></br></th>
          </tr>
          

          <tr>
            <th colSpan={5}><label for='name'>Distress Force Value  (80 % OF Realizablel Value )   :</label></th>
            <th colSpan="12"><input type='text' name='distressForceValue' id='distressForceValue' value={distressForceValue} readOnly className={styles.input} style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }}></input><br></br></th>
          </tr>
          <tr>
            <th rowSpan={1}><label for='26'>26:</label></th>
            <th colSpan={5}><label for='approxRentals'>Approx. Rentals in case of 100% complete property (Rs. Per Month)  :</label></th>
            <th colSpan="12"><input type='text' name='approxRentals' id='approxRentals' value={approxRentals} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th rowSpan={3}><label for='27'>27:</label></th>
            <th colSpan={4}><label for='name'>Government Guidelines Value :</label></th>
            <th colSpan="13"><input type='text' name='LandValue' id='LandValue' value={LandValue} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='LandPlotArea'>Land/plot Area(in Sq.ft.) :</label></th>
            <th colSpan="5"> <input type='text' name='LandPlotArea' id='LandPlotArea' value={LandPlotArea} onChange={handleChange}></input></th>

            <th colSpan={4}><label htmlFor='landPlotAreaDoc'>Land/plot Area(in Sq.ft.) :</label></th>
            <th colSpan="4"> <input type='text' name='landPlotAreaDoc' id='landPlotAreaDoc' value={landPlotAreaDoc} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='valueLandPHF'>Value of Land :</label></th>
            <th colSpan="13"> <input type='text' name='valueLandPHF' id='valueLandPHF' value={valueLandPHF} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th rowSpan={1}><label for='28'>28:</label></th>
            <th colSpan={17}><name>BOUNDARIES :</name></th>
          </tr>
          <tr>
            <th colSpan={4}><name>Boundaries:</name></th>
            <th colSpan={3}><name>NORTH</name></th>
            <th colSpan={3}><name>SOUTH</name></th>
            <th colSpan={4}><name>EAST</name></th>
            <th colSpan={4}><name>WEST</name></th>
          </tr>
          <tr>

            <th colSpan={4}><name>As per deed : </name></th>
            <td colSpan={3}><input for='East' type="text" placeholder='' id='East' className={styles.input} /></td>
            <td colSpan={3}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td></tr>

          <tr ><th colSpan={4}><name>Actual at site :</name></th>
            <td colSpan={3} ><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3} ><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4} ><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td></tr>

          <tr>
            <th rowSpan={1}><label for='28.1'>28.1:</label></th>
            <th colSpan={17}><name>DIMENSIONS :</name></th>
          </tr>
          <tr>
            <th colSpan={4}><name>Dimensions:</name></th>
            <th colSpan={3}><name>NORTH</name></th>
            <th colSpan={3}><name>SOUTH</name></th>
            <th colSpan={4}><name>EAST</name></th>
            <th colSpan={4}><name>WEST</name></th>
          </tr>
          <tr>

            <th colSpan={4}><name>As per deed : </name></th>
            <td colSpan={3}><input for='East' type="text" placeholder='' id='East' className={styles.input} /></td>
            <td colSpan={3}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td></tr>

          <tr ><th colSpan={4}><name>Actual at site :</name></th>
            <td colSpan={3} ><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3} ><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4} ><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td></tr>

          <tr>
            <th rowSpan={1}><label for='29'>29</label></th>
            <td colSpan={4}> <label htmlFor='BoundariesMatching'>Boundaries Matching :</label></td>
            <th colSpan="4"><input list='Boundaries Matching' type='text' name='BoundariesMatching' id='BoundariesMatching' value={BoundariesMatching} onChange={handleChange} />
              <datalist id="Boundaries Matching">
                <option value="Yes"></option>
                <option value="No"></option>
              </datalist></th>

            <td colSpan={4}><label htmlFor='demolitionRiskPHF'>Demolition List/ Risk - (Yes/ No/Low/High) :</label></td>
            <th colSpan="5"> <input type='text' name='demolitionRiskPHF' id='demolitionRiskPHF' value={demolitionRiskPHF} onChange={handleChange}></input></th>
          </tr>
          
          <tr>
            <th rowSpan={1}><label for='30'>30</label></th>
            <th colSpan={17}><name>NDMA Parameters :</name></th>
          </tr>
          <tr>
            <th colSpan={3}><label for="natureOfBuilding">Nature of Building / Wing :    </label></th>
            <th colSpan="3"><input list="NatureOfBuildingList" name='natureOfBuilding' id='natureOfBuilding' value={natureOfBuilding} onChange={handleChange} />
              <datalist id="NatureOfBuildingList">
                <option value="RESIDENTIAL"></option>
                <option value="COMMERCIAL"></option>
                <option value="INDUSTRIAL"></option>
              </datalist></th>

            <th colSpan={3}> <label for="Roof Construction">Structure Type:</label></th>
            <th colSpan="3"><input list="Roof Construction" name='RoofConstruction' id='RoofConstruction' value={RoofConstruction} onChange={handleChange} />
              <datalist id="Roof Construction">
                <option value="RCC"></option>
                <option value="Load Bearing"></option>
                <option value="Under-Construction"></option>
                <option value="GI Structure"></option>
              </datalist></th>

            <th colSpan={3}><label htmlFor="TypesOfFlooring">Types of flooring :</label></th>
            <th colSpan="3">
              <input list="TypesOfFlooringList" name='TypesOfFlooring' id='TypesOfFlooring' value={TypesOfFlooring} onChange={handleChange} />
              <datalist id="TypesOfFlooringList">
                <option value="Vitrified">Vitrified</option>
                <option value="Granite">Granite</option>
                <option value="Marble">Marble</option>
                <option value="Italian Marble Flooring">Italian Marble Flooring</option>
                <option value="Mosaic tile">Mosaic tile</option>
                <option value="Kota">Kota</option>
              </datalist>
              <br></br>
            </th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor="flooringTypePHF">Type of Masonry :</label></th>
            <th colSpan="3">
              <input list="FlooringTypePHFList" name='flooringTypePHF' id='flooringTypePHF' value={flooringTypePHF} onChange={handleChange} />
              <datalist id="FlooringTypePHFList">
                <option value="BRICK Masonry">Brick Masonry</option>
                <option value="Stone Masonry">Stone Masonry</option>
                <option value="Concrete Block Masonry">Concrete Block Masonry</option>
                <option value="AAC Block Masonry">AAC Block Masonry</option>
              </datalist>
              <br></br>
            </th>
            <th colSpan={3}><label for="seismicZonePHF">Property falls under Seismic Zone :    </label></th>
            <th colSpan="3"><input list="SeismicZonePHFList" name='PropertyFallsUnderSeismicZone' id='PropertyFallsUnderSeismicZone' value={PropertyFallsUnderSeismicZone} onChange={handleChange} />
              <datalist id="SeismicZonePHFList">
                <option value="Zone III"></option>
              </datalist></th>

            <th colSpan={3}><label for="shapeOfBuilding">Shape of Building :    </label></th>
            <th colSpan="3"><input list="ShapeOfBuildingList" name='shapeOfBuilding' id='shapeOfBuilding' value={shapeOfBuilding} onChange={handleChange} />
              <datalist id="ShapeOfBuildingList">
                <option value="Regular"></option>
              </datalist></th>
          </tr>
          <tr>
            <th colSpan={3}><label for="mortarType"> Mortar Type :    </label></th>
            <th colSpan="3"><input list="MortarTypeList" name='mortarType' id='mortarType' value={mortarType} onChange={handleChange} />
              <datalist id="MortarTypeList">
                <option value="Cement Concrete"></option>
                <option value="Lime morter"></option>
                <option value="Gauged mortar"></option>
              </datalist></th>

            <th colSpan={3}> <label for="roofType"> Roof  Type:</label></th>
            <th colSpan="3"><input list="RoofTypeList" name='roofType' id='roofType' value={roofType} onChange={handleChange} />
              <datalist id="RoofTypeList">
                <option value="RCC"></option>
                <option value="Load Bearing"></option>
                <option value="Under-Construction"></option>
              </datalist></th>

            <th colSpan={3}> <label for="fireExitAvailable">Fire Exit Available:</label></th>
            <th colSpan="3"><input list="FireExitList" name='fireExitAvailable' id='fireExitAvailable' value={fireExitAvailable} onChange={handleChange} />
              <datalist id="FireExitList">
                <option value="Available"></option>
                <option value="Not Available"></option>
              </datalist></th>
          </tr>
          </table>
          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <th colSpan={3}> <label for="concreteGrade">Concrete Grade:</label></th>
            <th colSpan="3"><input list="ConcreteGradeList" name='concreteGrade' id='concreteGrade' value={concreteGrade} onChange={handleChange} />
              <datalist id="ConcreteGradeList">
                <option value="M15"></option>
                <option value="M20"></option>
                <option value="M25"></option>
              </datalist></th>

            <th colSpan={3}><label for="PropertyFallsUnderFloodZone">Flood Prone Area :</label></th>
            <th colSpan="3"><input list="Property falls Under Flood Zone" name='PropertyFallsUnderFloodZone' id='PropertyFallsUnderFloodZone' value={PropertyFallsUnderFloodZone} onChange={handleChange} />
              <datalist id="Property falls Under Flood Zone">
                <option value="Yes"></option>
                <option value="No"></option>
              </datalist></th>

            <th colSpan={3}> <label for="steelGrade">Steel Grade:</label></th>
            <th colSpan="3"><input list="SteelGradeList" name='steelGrade' id='steelGrade' value={steelGrade} onChange={handleChange} />
              <datalist id="SteelGradeList">
                <option value="Fe415"></option>
                <option value="Fe500"></option>
              </datalist></th>
          </tr>
          <tr>
            <th colSpan={3}> <label for="expansionJoinAvailable">Expansion Join Available:</label></th>
            <th colSpan="3"><input list="ExpansionJoinList" name='expansionJoinAvailable' id='expansionJoinAvailable' value={expansionJoinAvailable} onChange={handleChange} />
              <datalist id="ExpansionJoinList">
                <option value="Available"></option>
                <option value="Not Available"></option>
              </datalist></th>

            <th colSpan={3}> <label for="projectedPartsAvailable">Projected Parts Available:</label></th>
            <th colSpan="3"><input list="ProjectedPartsList" name='projectedPartsAvailable' id='projectedPartsAvailable' value={projectedPartsAvailable} onChange={handleChange} />
              <datalist id="ProjectedPartsList">
                <option value="Available"></option>
                <option value="Not Available"></option>
              </datalist></th>

            <th colSpan={3}> <label for="groundSlopMoreThan20">Ground Slop More Than 20 %:</label></th>
            <th colSpan="3"><input list="GroundSlopList" name='groundSlopMoreThan20' id='groundSlopMoreThan20' value={groundSlopMoreThan20} onChange={handleChange} />
              <datalist id="GroundSlopList">
                <option value="Yes"></option>
                <option value="No"></option>
              </datalist></th>
          </tr>
          <tr>
            <th colSpan={3}> <label for="structuralSystem"> Structural System:</label></th>
            <th colSpan="3"><input list="StructuralSystemList" name='structuralSystem' id='structuralSystem' value={structuralSystem} onChange={handleChange} />
              <datalist id="StructuralSystemList">
                <option value="RCC Frame"></option>
                <option value="Load Bearing"></option>
              </datalist></th>
            <th colSpan={3}> <label for="soilType">Soil Type:</label></th>
            <th colSpan="3"><input list="SoilTypeList" name='soilType' id='soilType' value={soilType} onChange={handleChange} />
              <datalist id="SoilTypeList">
                <option value="Hard"></option>
                <option value="Medium"></option>
                <option value="Soft"></option>
              </datalist></th>
            <th colSpan={3}> <label for="soilLiquefiable">Soil Lique fiable:</label></th>
            <th colSpan="3"><input list="SoilLiquefiableList" name='soilLiquefiable' id='soilLiquefiable' value={soilLiquefiable} onChange={handleChange} />
              <datalist id="SoilLiquefiableList">
                <option value="Yes"></option>
                <option value="No"></option>
              </datalist></th>
          </tr>
          <tr>
            <th colSpan={3}> <label for="environmentExposurePHF">Environment Exposure Condition:</label></th>
            <th colSpan="3"><input list="EnvironmentExposurePHFList" name='environmentExposurePHF' id='environmentExposurePHF' value={environmentExposurePHF} onChange={handleChange} />
              <datalist id="EnvironmentExposurePHFList">
                <option value="Mild"></option>
                <option value="Moderate"></option>
                <option value="Severe"></option>
              </datalist></th>

            <th colSpan={3}> <label for="planAspectRatio">Plan Aspect Ratio:</label></th>
            <th colSpan="3"><input type='text' name='planAspectRatio' id='planAspectRatio' value={planAspectRatio} onChange={handleChange} /></th>

            <th colSpan={3}> <label for="soilSlopVulnerable">Soil Slop Vulnerable To Liquefiable:</label></th>
            <th colSpan="3"><input list="SoilSlopList" name='soilSlopVulnerable' id='soilSlopVulnerable' value={soilSlopVulnerable} onChange={handleChange} />
              <datalist id="SoilSlopList">
                <option value="Yes"></option>
                <option value="No"></option>
              </datalist></th>
          </tr>
          <tr>
            <th colSpan={3}> <label for="cycloneZoneWindSpeed">Cyclone Zone - Wind Speed:</label></th>
            <th colSpan="3"><input type='text' name='cycloneZoneWindSpeed' id='cycloneZoneWindSpeed' value={cycloneZoneWindSpeed} onChange={handleChange} /></th>
            <th colSpan={3}> <label for="coastalRegulatoryZone">Coastal Regulatory Zone:</label></th>
            <th colSpan="3"><input list="CoastalRegulatoryList" name='coastalRegulatoryZone' id='coastalRegulatoryZone' value={coastalRegulatoryZone} onChange={handleChange} />
              <datalist id="CoastalRegulatoryList">
                <option value="Yes"></option>
                <option value="No"></option>
              </datalist></th>
            <th colSpan={3}> <label for="soilStrata">Soil Strata:</label></th>
            <th colSpan="3"><input type='text' name='soilStrata' id='soilStrata' value={soilStrata} onChange={handleChange} /></th>
          </tr>

          <tr><th colSpan="18"><name>Remarks/Observation :</name></th></tr>
          <tr>
            <th colSpan={2}><label htmlFor="Remark1">Remark 1 :</label></th>
            <th colSpan={16}>
              <input
                type="text"
                id="Remark1"
                name="remark1"
                list="Remark1List"
                value={remark1}
                onChange={handleChange}
              />
              <datalist id="Remark1List">
                <option value="Address - " />
              </datalist>
              <br />
            </th>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor="Remark2">Remark 2 :</label></th>
            <th colSpan={16}>
              <input
                type="text"
                id="Remark2"
                name="remark2"
                list="Remark2List"
                value={remark2}
                onChange={handleChange}
              />
              <datalist id="Remark2List">
                <option value="" />
                <option value=" " />
                <option value="" />
                <option value="" />
                <option value="" />
              </datalist>
              <br />
            </th>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor="Remark3">Remark 3 :</label></th>
            <th colSpan={16}>
              <input
                type="text"
                id="Remark3"
                name="remark3"
                list="Remark3List"
                value={remark3}
                onChange={handleChange}
              />
              <datalist id="Remark3List">
                <option value="" />
                <option value="" />
                <option value="" />
                <option value="" />
                <option value="" />
              </datalist>
              <br />
            </th>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor="Remark4">Remark 4 :</label></th>
            <th colSpan={16}>
              <input
                type="text"
                id="Remark4"
                name="remark4"
                list="Remark4List"
                value={remark4}
                onChange={handleChange}
              />
              <datalist id="Remark4List">
                <option value="" />
                <option value="Address - " />
                <option value="" />
                <option value="Report released on the basis of Sale Deed Draft, Sanction Plan, index II, Commencement Certificate, Approved Drawing plan" />
                <option value="" />
              </datalist>
              <br />
            </th>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor="Remark5">Remark 5 :</label></th>
            <th colSpan={16}>
              <input
                type="text"
                id="Remark5"
                name="remark5"
                list="Remark5List"
                value={remark5}
                onChange={handleChange}
              />
              <datalist id="Remark5List">
                <option value="" />
                <option value=" " />
                <option value="" />
                <option value="" />
                <option value="" />
              </datalist>
              <br />
            </th>
          </tr>
         

          <tr><td colSpan={2}> <name>Declartion :</name></td>
            <td colSpan="16">
              <p> Declaration : (We hereby declare that)
                (1) We have no direct or indirect interest in the property valued.<br></br>
                (2) The property was inspected by our authorized representative along with the ownerâ€™s representative and information furnished in the report is true & correct to the best of our knowledge & as per the documents provided by financial Institution or Property Owner (we have not done any due diligence on the documents shared with us for the purpose of this valuation).<br></br>
                (3) This report is for technical valuation and should not be read in any legal context. Report does not certify or confirm any ownership or title or physical/legal possession of the property that has been valued thus financial firm or client should independently verify authenticity of all title & other documents.<br></br>
                (4) The market value indicated in the report, is an opinion of the value prevailing on the date moreover financial firm or client is free to obtain other Independent opinions on the same.<br></br>
                (5) The fair Market value of such properties vary, depending on the future market conditions and scenarios thus the valuation needs to be periodically reviewed.<br></br>
                (6) Compliance with statutory regulations pertaining to mortgage or property loans is the responsibility of the lending institutions. Legal Opinion on the subject property is also the responsibility of lending institution.<br></br>
                (7) We have never been debarred or convicted by any court of law. The valuation report has been prepared for mortgage purpose.<br></br>
                (8) I have not been found guilty of misconduct in my professional capacity.<br></br>
                (9) The collective liability of shall not in any event exceed the professional fee charged for the Project
              </p><br></br></td></tr>

          <tr>
            <td colSpan={4}><label htmlFor='placePHF'>Place : :</label></td>
            <th colSpan="5"> <input type='text' name='placePHF' id='placePHF' value={placePHF} onChange={handleChange}></input></th>
            <td colSpan={4}><label htmlFor='authorizedSignatory'>Authorized Signatory:- :</label></td>
            <th colSpan="5"> <input type='text' name='authorizedSignatory' id='authorizedSignatory' value={authorizedSignatory} onChange={handleChange}></input></th>
          </tr>

         </table>
          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr><td colSpan="18"><name>PHOTOGRAPHS OF PROPERTY:</name></td></tr>

          <tr>
            <td colSpan="9">
              <name>{formData.UploadphotoHall_label || 'Hall'}:</name>
              {formData.UploadphotoHall ? (
                <div>
                  <img
                    src={formData.UploadphotoHall}
                    alt={formData.UploadphotoHall_label || 'Hall'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoHall')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoHall'>Upload photo Hall:</label>
                  <input type='file' name='UploadphotoHall' id='UploadphotoHall' onChange={handleFileChange} />
                </>
              )}
            </td>
            <td colSpan="9">
              <name>{formData.UploadphotoKichen_label || 'Kitchen'}:</name>
              {formData.UploadphotoKichen ? (
                <div>
                  <img
                    src={formData.UploadphotoKichen}
                    alt={formData.UploadphotoKichen_label || 'Kitchen'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoKichen')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoKichen'>Upload photo Kitchen:</label>
                  <input type='file' name='UploadphotoKichen' id='UploadphotoKichen' onChange={handleFileChange} />
                </>
              )}
            </td>
          </tr>

          <tr>
            <td colSpan="9">
              <name>{formData.UploadphotoBedroom_label || 'Bedroom'}:</name>
              {formData.UploadphotoBedroom ? (
                <div>
                  <img
                    src={formData.UploadphotoBedroom}
                    alt={formData.UploadphotoBedroom_label || 'Bedroom'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoBedroom')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoBedroom'>Upload photo Bedroom:</label>
                  <input type='file' name='UploadphotoBedroom' id='UploadphotoBedroom' onChange={handleFileChange} />
                </>
              )}
            </td>
            <td colSpan="9">
              <name>{formData.UploadphotoOtherRoom_label || 'Other Room'}:</name>
              {formData.UploadphotoOtherRoom ? (
                <div>
                  <img
                    src={formData.UploadphotoOtherRoom}
                    alt={formData.UploadphotoOtherRoom_label || 'Other Room'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoOtherRoom')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoOtherRoom'>Upload photo other room:</label>
                  <input type='file' name='UploadphotoOtherRoom' id='UploadphotoOtherRoom' onChange={handleFileChange} />
                </>
              )}
            </td>
          </tr>
           </table>
          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
          <th colSpan="9">
              <name>{formData.UploadphotoOtherPhoto_label || 'Other Photo'}:</name>
              {formData.UploadphotoOtherPhoto ? (
                <div>
                  <img
                    src={formData.UploadphotoOtherPhoto}
                    alt={formData.UploadphotoOtherPhoto_label || 'Other Photo'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoOtherPhoto')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoOtherPhoto'>Upload photo other photo:</label>
                  <input type='file' name='UploadphotoOtherPhoto' id='UploadphotoOtherPhoto' onChange={handleFileChange} />
                </>
              )}
            </th>

            <th colSpan="9">
              <name>{formData.UploadphotoExternalPhoto_label || 'External Photo'}:</name>
              {formData.UploadphotoExternalPhoto ? (
                <div>
                  <img
                    src={formData.UploadphotoExternalPhoto}
                    alt={formData.UploadphotoExternalPhoto_label || 'External Photo'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoExternalPhoto')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoExternalPhoto'>Upload photo external photo:</label>
                  <input type='file' name='UploadphotoExternalPhoto' id='UploadphotoExternalPhoto' onChange={handleFileChange} />
                </>
              )}
            </th>
          </tr>

          <tr>
            <th colSpan="9">
              <name>{formData.UploadphotoFrontSite_label || 'Front Site'}:</name>
              {formData.UploadphotoFrontSite ? (
                <div>
                  <img
                    src={formData.UploadphotoFrontSite}
                    alt={formData.UploadphotoFrontSite_label || 'Front Site'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoFrontSite')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoFrontSite'>Upload photo front site:</label>
                  <input type='file' name='UploadphotoFrontSite' id='UploadphotoFrontSite' onChange={handleFileChange} />
                </>
              )}
            </th>


            <th colSpan="9">
              <name>{formData.UploadphotoRoadSite_label || 'Road Site'}:</name>
              {formData.UploadphotoRoadSite ? (
                <div>
                  <img
                    src={formData.UploadphotoRoadSite}
                    alt={formData.UploadphotoRoadSite_label || 'Road Site'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoRoadSite')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoRoadSite'>Upload photo road site:</label>
                  <input type='file' name='UploadphotoRoadSite' id='UploadphotoRoadSite' onChange={handleFileChange} />
                </>
              )}
            </th>
          </tr>

        </table>
          <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          <tr>
            <th colSpan="9">
              <name>{formData.UploadphotoSelfieWithProperty_label || 'Selfie with Property'}:</name>
              {formData.UploadphotoSelfieWithProperty ? (
                <div>
                  <img
                    src={formData.UploadphotoSelfieWithProperty}
                    alt={formData.UploadphotoSelfieWithProperty_label || 'Selfie with Property'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoSelfieWithProperty')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoSelfieWithProperty'>Upload photo selfie with property:</label>
                  <input type='file' name='UploadphotoSelfieWithProperty' id='UploadphotoSelfieWithProperty' onChange={handleFileChange} />
                </>
              )}
            </th>
            <th colSpan="9">
              <name>{formData.UploadphotoSelfieWithPerson_label || 'Selfie with Person'}:</name>
              {formData.UploadphotoSelfieWithPerson ? (
                <div>
                  <img
                    src={formData.UploadphotoSelfieWithPerson}
                    alt={formData.UploadphotoSelfieWithPerson_label || 'Selfie with Person'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoSelfieWithPerson')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoSelfieWithPerson'>Upload photo selfie with person met at property:</label>
                  <input type='file' name='UploadphotoSelfieWithPerson' id='UploadphotoSelfieWithPerson' onChange={handleFileChange} />
                </>
              )}
            </th>
          </tr>
           </table>
          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <td colSpan="18">
            <name>{formData.Uploadphotosatelitemap_label || 'Satellite Map'}:</name>
            {formData.Uploadphotosatelitemap ? (
              <div>
                <img
                  src={formData.Uploadphotosatelitemap}
                  alt={formData.Uploadphotosatelitemap_label || 'Satellite Map'}
                  style={{ maxWidth: '100%', height: 'auto', marginTop: '10px' }}
                />
                <button
                  type="button"
                  onClick={() => handleDeletePhoto('Uploadphotosatelitemap')}
                  className={styles.deletePhotoButton}
                >
                  Delete Photo
                </button>
              </div>
            ) : (
              <>
                <label htmlFor='Uploadphotosatelitemap'>Upload photo satelite map:</label>
                <input type='file' name='Uploadphotosatelitemap' id='Uploadphotosatelitemap' onChange={handleFileChange} />
              </>
            )}
            <br />
          </td>

        </table>
      </div>
    </div>
  )
}

