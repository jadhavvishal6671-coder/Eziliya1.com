import React, { useMemo, useRef, useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { toast } from 'react-toastify'
import axios from 'axios'
import styles from './WesternFinance.module.css'
import quickStyles from '../../components/au small finance/Ausmallfinanceform.module.css'
import StageCalculater from '../../components/stage calculater/StageCalculater'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import logopng from '../../assets/logo.png'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export default function IFLFinanceFinalReport() {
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
      setFormData(location.state.formData);
      console.log('Form data set successfully');
    } else {
      console.warn('⚠️ No form data received from navigation state');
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

  const handleSaveReport = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) { toast.error('Please login to save the report'); return; }
      const reportData = {
        ...formData,
        status: 'draft',
        assignedTo: 'office-engineer',
        workflowStage: 'office-engineer'
      };
      const formId = location.state?.formId || savedReportId;
      if (!formId) { toast.error('No form ID found. Please start from the form page.'); return; }
      const response = await axios.put(`${API_BASE_URL}/ausmall-finance-form/${formId}`, reportData);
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
    // Hide buttons
    clonedDoc.querySelectorAll('button').forEach(btn => {
      btn.style.display = 'none'
    })
    // Hide file inputs & their empty containers
    tableEl.querySelectorAll('input[type="file"]').forEach(input => {
      const parent = input.parentElement
      if (parent && !parent.querySelector('img')) {
        parent.style.display = 'none'
      } else {
        input.style.display = 'none'
      }
    })
    // Hide upload labels
    tableEl.querySelectorAll('label').forEach(label => {
      const f = label.getAttribute('for') || ''
      if (f.includes('Upload') || f.includes('photo') || f.includes('Photo') || label.textContent.includes('Upload')) {
        label.style.display = 'none'
      }
    })
    // Remove rows that only have empty file inputs (no photo uploaded)
    const rowsToRemove = []
    tableEl.querySelectorAll('tr').forEach(row => {
      const hasFile = row.querySelector('input[type="file"]')
      const hasPhotoLabel = row.querySelector('label[for*="photo"], label[for*="Photo"]')
      if (hasFile || hasPhotoLabel) {
        const imgs = row.querySelectorAll('img')
        let valid = false
        imgs.forEach(img => { if (img.src && img.src !== '' && img.src !== 'null' && !img.src.includes('logo')) valid = true })
        if (!valid) rowsToRemove.push(row)
      }
    })
    rowsToRemove.forEach(row => row.parentNode && row.parentNode.removeChild(row))

    // Style table & cells
    tableEl.style.backgroundColor = '#ffffff'
    tableEl.style.borderCollapse = 'collapse'
    tableEl.style.width = '100%'
    tableEl.style.margin = '0'
    tableEl.style.padding = '0'
    tableEl.querySelectorAll('td, th').forEach(cell => {
      cell.style.backgroundColor = '#ffffff'
      cell.style.color = '#000000'
      cell.style.border = '1px solid #000000'
      cell.style.padding = '8px'
    })
    // Replace inputs with spans
    tableEl.querySelectorAll('input:not([type="file"]), textarea, select').forEach(input => {
      const value = input.value || input.getAttribute('value') || ''
      const span = clonedDoc.createElement('span')
      span.textContent = value
      span.style.cssText = 'display:inline-block;width:100%;padding:4px 6px;font-family:Arial,sans-serif;font-size:13px;font-weight:500;color:#000;background:#fff;border:none;box-sizing:border-box;line-height:1.4;white-space:pre-wrap;word-break:break-word;'
      input.parentNode.replaceChild(span, input)
    })
    // Fix colors on all visible elements
    tableEl.querySelectorAll('label, h1, h2, h3, h4, h5, h6, p, span, div').forEach(el => {
      if (el.style.display === 'none') return
      if (!el.style.color || el.style.color === 'transparent') el.style.color = '#000000'
      el.style.opacity = '1'
      el.style.visibility = 'visible'
    })
    tableEl.querySelectorAll('name').forEach(el => {
      if (el.style.display === 'none') return
      if (!el.style.color) el.style.color = 'green'
      el.style.opacity = '1'
      el.style.visibility = 'visible'
    })
    tableEl.querySelectorAll('img').forEach(img => {
      img.style.display = 'block'
      img.style.visibility = 'visible'
      img.style.opacity = '1'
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
      img.style.maxWidth = '100%'
      img.style.height = 'auto'
    })
    // Fix caption styles
    tableEl.querySelectorAll('caption').forEach(caption => {
      caption.style.display = 'table-caption'
      caption.style.captionSide = 'top'
      caption.style.backgroundColor = '#ffffff'
      caption.style.padding = '0'
      caption.style.margin = '0'
      caption.style.border = 'none'
      caption.style.width = '100%'
      caption.style.textAlign = 'center'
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

      // Collect all top-level tables inside the report wrapper
      const allTables = Array.from(reportRef.current.querySelectorAll(':scope > table'))

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true, precision: 16 })
      const pageWidth = pdf.internal.pageSize.getWidth()   // 210mm
      const pageHeight = pdf.internal.pageSize.getHeight() // 297mm
      const margin = 8
      const contentWidthMm = pageWidth - margin * 2        // 194mm
      const contentHeightMm = pageHeight - margin * 2      // 281mm

      let pageIndex = 0

      for (let ti = 0; ti < allTables.length; ti++) {
        const tableEl = allTables[ti]

        // Skip photo tables that have no uploaded images
        const hasAnyImage = tableEl.querySelector('img[src]')
        const hasOnlyFileInputs = !hasAnyImage && tableEl.querySelectorAll('input[type="file"]').length > 0 && tableEl.querySelectorAll('tr').length <= 3
        if (hasOnlyFileInputs) continue

        // Record each fixed-size photo's box width and natural size for the clone
        tableEl.querySelectorAll('img[data-fixed]').forEach(img => {
          img.dataset.boxw = img.clientWidth
          img.dataset.nw = img.naturalWidth
          img.dataset.nh = img.naturalHeight
        })

        // Render this table to canvas using html2canvas
        let tableCanvas = await html2canvas(tableEl, {
          scale: 2.5,
          useCORS: true,
          allowTaint: false,
          backgroundColor: '#ffffff',
          logging: false,
          scrollX: 0,
          scrollY: -window.scrollY,
          windowWidth: tableEl.scrollWidth,
          windowHeight: tableEl.scrollHeight,
          width: tableEl.scrollWidth,
          height: tableEl.scrollHeight,
          imageTimeout: 15000,
          removeContainer: true,
          foreignObjectRendering: false,
          onclone: (clonedDoc, clonedEl) => {
            clonedEl.style.margin = '0'
            clonedEl.style.padding = '0'
            prepareTableClone(clonedEl, clonedDoc)
          },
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

        // mm per canvas pixel ratio for this table
        const pxPerMm = tableCanvas.width / contentWidthMm
        const tableHeightMm = tableCanvas.height / pxPerMm

        if (tableHeightMm <= contentHeightMm) {
          // ---- Table fits on one page ----
          if (pageIndex > 0) pdf.addPage()
          const imgData = tableCanvas.toDataURL('image/jpeg', 0.92)
          pdf.addImage(imgData, 'JPEG', margin, margin, contentWidthMm, tableHeightMm, undefined, 'FAST')
          pageIndex++
        } else {
          // ---- Table is taller than one page — slice it ----
          const pageSlicePx = Math.floor(contentHeightMm * pxPerMm)
          const sliceCanvas = document.createElement('canvas')
          sliceCanvas.width = tableCanvas.width
          const sliceCtx = sliceCanvas.getContext('2d', { alpha: false })
          let renderedPx = 0

          while (renderedPx < tableCanvas.height) {
            const remaining = tableCanvas.height - renderedPx
            // Absorb a tiny (rounding-sized) remainder instead of emitting an almost-empty extra page
            const slicePx = remaining <= pageSlicePx + 4 ? remaining : pageSlicePx
            sliceCanvas.height = slicePx
            sliceCtx.fillStyle = '#ffffff'
            sliceCtx.fillRect(0, 0, sliceCanvas.width, slicePx)
            sliceCtx.drawImage(tableCanvas, 0, renderedPx, tableCanvas.width, slicePx, 0, 0, tableCanvas.width, slicePx)
            const imgData = sliceCanvas.toDataURL('image/jpeg', 0.92)
            const sliceHeightMm = slicePx / pxPerMm
            if (pageIndex > 0) pdf.addPage()
            pdf.addImage(imgData, 'JPEG', margin, margin, contentWidthMm, sliceHeightMm, undefined, 'FAST')
            renderedPx += slicePx
            pageIndex++
          }
        }
      }

      if (pageIndex === 0) {
        toast.error('Could not capture the report. Please try again.')
        return
      }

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
    if (type === 'file') { setFormData((prev) => ({ ...prev, [name]: files?.[0] || null })); return; }
    if (type === 'checkbox') { setFormData((prev) => ({ ...prev, [name]: checked })); return; }
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === 'TotalFairMarketValue') {
        const v = parseFloat(value) || 0;
        updated.ForcedSaleValue = v > 0 ? (v * 0.8).toFixed(2) : '';
      }
      if (name === 'TotalFairMarketValues') {
        const v = parseFloat(value) || 0;
        updated.ForcedSaleValue = v > 0 ? (v * 0.8).toFixed(2) : '';
      }
      if (name === 'SBUA' || name === 'AdoptedRate') {
        const sbua = parseFloat(name === 'SBUA' ? value : prev.SBUA) || 0;
        const adoptedRate = parseFloat(name === 'AdoptedRate' ? value : prev.AdoptedRate) || 0;
        const totalValue = sbua * adoptedRate;
        updated.TotalValue = sbua > 0 && adoptedRate > 0 ? totalValue.toFixed(2) : '0';
        const additionalsCost = parseFloat(prev.AdditionalsCost) || 0;
        const newTV = sbua > 0 && adoptedRate > 0 ? totalValue : (parseFloat(prev.TotalValue) || 0);
        const fmv = newTV + additionalsCost;
        updated.TotalFairMarketValue = (newTV > 0 || additionalsCost > 0) ? fmv.toFixed(2) : '0';
        if (parseFloat(updated.TotalFairMarketValue) > 0) {
          updated.ForcedSaleValue = (parseFloat(updated.TotalFairMarketValue) * 0.8).toFixed(2);
        }
      }
      if (name === 'TotalValue' || name === 'AdditionalsCost') {
        const totalValue = parseFloat(name === 'TotalValue' ? value : prev.TotalValue) || 0;
        const additionalsCost = parseFloat(name === 'AdditionalsCost' ? value : prev.AdditionalsCost) || 0;
        const fmv = totalValue + additionalsCost;
        updated.TotalFairMarketValue = (totalValue > 0 || additionalsCost > 0) ? fmv.toFixed(2) : '0';
        if (parseFloat(updated.TotalFairMarketValue) > 0) {
          updated.ForcedSaleValue = (parseFloat(updated.TotalFairMarketValue) * 0.8).toFixed(2);
        }
      }
      if (name === 'LandPlotArea' || name === 'RecommendedRate' || name === 'SpecialAmenities') {
        const landPlotArea = parseFloat(name === 'LandPlotArea' ? value : prev.LandPlotArea) || 0;
        const recommendedRate = parseFloat(name === 'RecommendedRate' ? value : prev.RecommendedRate) || 0;
        const specialAmenities = parseFloat(name === 'SpecialAmenities' ? value : prev.SpecialAmenities) || 0;
        const tlv = (landPlotArea * recommendedRate) + specialAmenities;
        updated.TotalLandValue = (landPlotArea > 0 || recommendedRate > 0 || specialAmenities > 0) ? tlv.toFixed(2) : '0';
      }
      if (name === 'AdoptableBuiltUpArea' || name === 'ConstructionCost') {
        const aba = parseFloat(name === 'AdoptableBuiltUpArea' ? value : prev.AdoptableBuiltUpArea) || 0;
        const cc = parseFloat(name === 'ConstructionCost' ? value : prev.ConstructionCost) || 0;
        updated.Totalvalue = (aba > 0 || cc > 0) ? (aba * cc).toFixed(2) : '0';
      }
      if (name === 'TotalLandValue' || name === 'Totalvalue' || name === 'AdditionalCosts' ||
          name === 'AdoptableBuiltUpArea' || name === 'ConstructionCost' || name === 'amenitiesUnderConstruction') {
        // resolve each component — if Totalvalue was just recalculated above, use updated value
        const tlv = parseFloat(name === 'TotalLandValue' ? value : (name === 'LandPlotArea' || name === 'RecommendedRate' || name === 'SpecialAmenities' ? updated.TotalLandValue : prev.TotalLandValue)) || 0;
        const tcv = parseFloat(updated.Totalvalue ?? (name === 'Totalvalue' ? value : prev.Totalvalue)) || 0;
        const ac  = parseFloat(name === 'AdditionalCosts' ? value : prev.AdditionalCosts) || 0;
        const ami = parseFloat(name === 'amenitiesUnderConstruction' ? value : prev.amenitiesUnderConstruction) || 0;

        // TotalFairMarketValues (existing field used elsewhere)
        const tfmv = tlv + tcv + ac;
        updated.TotalFairMarketValues = (tlv > 0 || tcv > 0 || ac > 0) ? tfmv.toFixed(2) : '0';
        if (parseFloat(updated.TotalFairMarketValues) > 0) {
          updated.ForcedSaleValue = (parseFloat(updated.TotalFairMarketValues) * 0.8).toFixed(2);
        }

        // valueAfterCompletion = Land Total + Construction Total + Amenities
        const vac = tlv + tcv + ami;
        updated.valueAfterCompletion = (tlv > 0 || tcv > 0 || ami > 0) ? vac.toFixed(2) : '0';

        // DISTRESSED / FORCED VALUE = valueAfterCompletion × 80%
        updated.TotalForcedDistressedValuecomplete = vac > 0 ? (vac * 0.8).toFixed(2) : '0';
      }
      return updated;
    });
  };

  const handleFileChange = (e) => {
    const { name } = e.target;
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => { setFormData((prev) => ({ ...prev, [name]: reader.result })); };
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
  const coApplicantsName = formData.coApplicantsName || '';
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
  const verificationTypeName = formData.verificationTypeName || '';
  const connectivity = formData.connectivity || '';
  const siteAccess = formData.siteAccess || '';
  const neighborInquiry = formData.neighborInquiry || '';
  const eMeterMatching = formData.eMeterMatching || '';
  const sanctionPlanProvided = formData.sanctionPlanProvided || '';
  const sanctionPermitNo = formData.sanctionPermitNo || '';
  const dateOfSanctionNoOfFloors = formData.dateOfSanctionNoOfFloors || '';
  const sanctionValidTill = formData.sanctionValidTill || '';
  const sanctionedAreas = formData.sanctionedAreas || '';
  const sanctioningAuthority = formData.sanctioningAuthority || '';
  const municipalDaCompliance = formData.municipalDaCompliance || '';
  const noOfTenantsDetails = formData.noOfTenantsDetails || '';
  const noOfLifts = formData.noOfLifts || '';
  const basementFloor = formData.basementFloor || '';
  const mezzanineFloor = formData.mezzanineFloor || '';
  const groundFloor = formData.groundFloor || '';
  const firstFloor = formData.firstFloor || '';
  const secondFloor = formData.secondFloor || '';
  const upperFloors = formData.upperFloors || '';
  const floorNoForFlat = formData.floorNoForFlat || '';
  const accommodationOfFlat = formData.accommodationOfFlat || '';
  const accommodationOfFlatExtra = formData.accommodationOfFlatExtra || '';
  const interiorFinishing = formData.interiorFinishing || '';
  const doorWindowFittings = formData.doorWindowFittings || '';
  const isCoveredUnderPMAY = formData.isCoveredUnderPMAY || '';
  const isNearWaterBody = formData.isNearWaterBody || '';
  const basicAmenitiesAvailable = formData.basicAmenitiesAvailable || '';
  const environmentExposure = formData.environmentExposure || '';
  const isLandslideZone = formData.isLandslideZone || '';
  const tenantOccupied = formData.tenantOccupied || '';
  const totalValueOfProperty = formData.totalValueOfProperty || '';
  const valuationDoneEarlier = formData.valuationDoneEarlier || '';
  const negativityInDetail = formData.negativityInDetail || '';
  const litigationObserved = formData.litigationObserved || '';
  const stageOfConstruction = formData.stageOfConstruction || '';
  const amenitiesUnderConstruction = formData.amenitiesUnderConstruction || '';
  const valueAfterCompletion = formData.valueAfterCompletion || '';
  const floodProneArea = formData.floodProneArea || '';
  const iflFileRefNo = formData.iflFileRefNo || '';
  const iflDateOfReport = formData.iflDateOfReport || '';
  const iflDateOfReportRelease = formData.iflDateOfReportRelease || '';
  const iflBranchName = formData.iflBranchName || '';
  const iflApplicantsName = formData.iflApplicantsName || '';
  const iflDateOfSiteVisit = formData.iflDateOfSiteVisit || '';
  const iflAddressAsPerActualSite = formData.iflAddressAsPerActualSite || '';
  const iflPersonMetAtSiteName = formData.iflPersonMetAtSiteName || '';
  const floorwiseContactPerson = formData.floorwiseContactPerson || '';
  const iflPropertyDemarcated = formData.iflPropertyDemarcated || '';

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

      {Object.keys(formData).length === 0 && (
        <div className={styles.warningBox}>
          <h2 className={styles.warningTitle}>⚠️ No Form Data Received</h2>
          <p className={styles.warningText}>The form was submitted without any data. Please go back and fill out the form before submitting.</p>
          <p className={styles.warningTextSmall}>Debug: formData has {Object.keys(formData).length} fields</p>
        </div>
      )}

      <div className={styles.downloadSection}>
        <button
          onClick={handleSaveReport}
          disabled={isSaving}
          className={styles.saveBtn}
        >
          {isSaving ? 'Saving...' : savedReportId ? 'Update Report' : 'Save Final Report Draft'}
        </button>
        <button onClick={handleDownloadPdf} disabled={isDownloadingPdf} className={styles.downloadBtn}>
          {isDownloadingPdf ? 'Generating PDF...' : 'Download PDF'}
        </button>
      </div>

      <div
        ref={reportRef}
        data-pdf-root="iflFinance"
        className={styles.reportWrapper}
        style={formData.firmBackgroundLogo ? {
          backgroundImage: `url(${formData.firmBackgroundLogo})`,
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat',
          backgroundSize: '50%',
          backgroundAttachment: 'fixed'
        } : undefined}
      >
        {formData.firmBackgroundLogo && (
          <div
            className={styles.bgOverlay}
            style={{ backgroundImage: `url(${formData.firmBackgroundLogo})` }}
          />
        )}

        <table className={styles.reportTable} style={{marginBottom:"10px"}}>
          <caption>
            <div className={styles.captionOuter}>
              <div className={styles.captionInner}>
                <div className={styles.captionTopBar} />
                <div className={styles.captionContent}>
                  <div className={styles.captionCenter}>
                    <div className={styles.captionTitle}>SHRIKRISHNA</div>
                    <div className={styles.captionSubtitle}>CONSULTANCY</div>
                    <div className={styles.captionDivider} />
                    <div className={styles.captionDetails}>
                      <div className={styles.captionDetailsBold}>ENGG. PANKAJ SUDAM BAGUL B.E. CIVIL</div>
                      <div>REG.NO. NSK/CCT/34AB/PSB/337/42/CT-|/2020-2021</div>
                      <div>Email: SHRIKRISHNACONSULTANCY210@GMAIL.COM</div>
                      <div>MB.NO. 9730566537 / 7276113770</div>
                    </div>
                  </div>
                </div>
                <div className={styles.captionBottomBar} />
              </div>
            </div>
          </caption>

          <tr>
            <th colSpan="18"><name>Valuation report:</name></th>
          </tr>
          <tr>
            <th colSpan={9} ><name> Executive Summary</name></th>
            <th colSpan={9} ><name> Property details</name></th>
          </tr>

          <tr>
            <th colSpan={4}><label htmlFor='dateOfReportRelease'>Date of Report release :</label></th>
            <th colSpan="5"><input type='text' name='dateOfReportRelease' id='dateOfReportRelease' value={dateOfReportRelease} onChange={handleChange} /></th>
            <th colSpan={4}><label htmlFor='PropertyDemarcatedSeparatly'>Is the Property deamarcated?  :</label></th>
            <th colSpan="5"><input list="PropertyDemarcatedSeparatlyList" name='PropertyDemarcatedSeparatly' id='PropertyDemarcatedSeparatly' value={PropertyDemarcatedSeparatly} onChange={handleChange} />
              <datalist id="PropertyDemarcatedSeparatlyList"><option value="Yes" /><option value="No" /></datalist><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='branchNameId'>Branch name/ID :</label></th>
            <th colSpan="5"><input type='text' name='branchNameId' id='branchNameId' value={formData.branchNameId ?? ''} onChange={handleChange} /></th>
            <th colSpan={4}><label htmlFor='addressAsPerActualSite'>Address as per actual at site :</label></th>
            <th colSpan="5"><input type='text' name='addressAsPerActualSite' id='addressAsPerActualSite' value={addressAsPerActualSite} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='proposalIdApplicationNo'>Application No :</label></th>
            <th colSpan="5"><input type='text' name='proposalIdApplicationNo' id='proposalIdApplicationNo' value={proposalIdApplicationNo} onChange={handleChange} /></th>
            <td colSpan={4}><label htmlFor='BoundariesMatching'>Bounadries Match with Site investigation?:</label></td>
            <th colSpan="5"><input list='BoundariesMatchingList' type='text' name='BoundariesMatching' id='BoundariesMatching' value={BoundariesMatching} onChange={handleChange} />
              <datalist id="BoundariesMatchingList"><option value="Yes" /><option value="No" /></datalist></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='applicantsName'>Applicant :</label></th>
            <th colSpan="5"><input type='text' name='applicantsName' id='applicantsName' value={applicantsName} onChange={handleChange} /></th>
            <th colSpan={4}><label htmlFor='dateOfSiteVisit'>Date of Site Visit :</label></th>
            <th colSpan="5"><input type='text' name='dateOfSiteVisit' id='dateOfSiteVisit' value={dateOfSiteVisit} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={18} ><name>Valuation details.</name></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='RecommendedRate'>Land rate considered for valuation  :</label></th>
            <td colSpan="5"><input type='text' name='RecommendedRate' id='RecommendedRate' value={RecommendedRate} onChange={handleChange} /></td>
            <th colSpan={4}><label htmlFor='LandPlotArea'>Land area considered for valuation  :</label></th>
            <th colSpan="5"><input type='text' name='LandPlotArea' id='LandPlotArea' value={LandPlotArea} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='TotalLandValue'>Total Land Value(in Rs) :</label></th>
            <th colSpan="5"><input type='text' name='TotalLandValue' id='TotalLandValue' value={TotalLandValue} onChange={handleChange} /></th>
            <th colSpan={4}><label htmlFor='AdoptableBuiltUpArea'>Built-up area considered for valuation :</label></th>
            <th colSpan="5"><input type='text' name='AdoptableBuiltUpArea' id='AdoptableBuiltUpArea' value={AdoptableBuiltUpArea} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='ConstructionCost'>Construction Cost (per sq.ft) :</label></th>
            <th colSpan="3"><input type='text' name='ConstructionCost' id='ConstructionCost' value={ConstructionCost} onChange={handleChange} /><br /></th>

            <th colSpan={3}><label htmlFor='AdditionalCosts'>Amenties :</label></th>
             <th colSpan="3"><input type='text' name='amenitiesUnderConstruction' id='amenitiesUnderConstruction' value={amenitiesUnderConstruction} onChange={handleChange} /><br /></th>

            <th colSpan={3}><label htmlFor='TotalFairMarketValues'>Total fair market value of Land & Building </label></th>
            <th colSpan="3"><input type='text' name='TotalFairMarketValues' id='TotalFairMarketValues' value={TotalFairMarketValues} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={18} ><name>TECHNICAL I - VALUATION REPORT - IIFL SAMASTA FINANCE LIMITED</name></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='iflFileRefNo'>File Ref NO. / LAN No. - :</label></th>
            <th colSpan="5"><input type='text' name='iflFileRefNo' id='iflFileRefNo' value={iflFileRefNo} onChange={handleChange} /></th>
            <th colSpan={4}><label htmlFor='iflDateOfReportRelease'>Date of Report release :</label></th>
            <th colSpan="5"><input type='text' name='iflDateOfReportRelease' id='iflDateOfReportRelease' value={iflDateOfReportRelease} onChange={handleChange} /></th>

          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='verificationTypeName'>Verification Type </label></th>
            <th colSpan="14"><input type='text' name='verificationTypeName' id='verificationTypeName' value={verificationTypeName} onChange={handleChange} /></th></tr>
            <tr>
            <th colSpan={4}><label htmlFor="nameOfvaluationAgency">Valuer Name,Contact Details,Email ID </label></th>
            <th colSpan="14"><input list="NameValuationAgency" name='nameOfvaluationAgency' id='nameOfvaluationAgency' value={nameOfvaluationAgency} onChange={handleChange} />
              <datalist id="NameValuationAgency"><option value="MR. PANKAJ SUDAM BAGUL Mb.No.9422772414, mail–vastuvishwashubhum@gmail.com" />
                <option value="VASTUVISHWA , PANKAJ SUDAM BAGUL" /></datalist></th>
          </tr>


          <tr>
            <th colSpan={4}><label htmlFor='iflDateOfReport'>Date of Report  :</label></th>
            <th colSpan="14"><input type='text' name='iflDateOfReport' id='iflDateOfReport' value={iflDateOfReport} onChange={handleChange} /></th></tr>
          <tr>
            <th colSpan={4}><label htmlFor='iflBranchName'>Branch name:</label></th>
            <th colSpan="5"><input type='text' name='iflBranchName' id='iflBranchName' value={iflBranchName} onChange={handleChange} /></th>
            <th colSpan={4}><label htmlFor='requestedFrom'>Distance :</label></th>
            <th colSpan="5"><input type='text' name='requestedFrom' id='requestedFrom' value={requestedFrom} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='transactionType'>Loan Type:</label></th>
            <th colSpan="14"><input type='text' name='transactionType' id='transactionType' value={transactionType} onChange={handleChange} /><br /></th>
          </tr>

          
          <tr>
            <th colSpan={4}><label htmlFor='iflApplicantsName'>Name of Customer :</label></th>
            <th colSpan="14"><input type='text' name='iflApplicantsName' id='iflApplicantsName' value={iflApplicantsName} onChange={handleChange} /></th>
          </tr>
          
          <tr>
            <th colSpan={4}><label htmlFor='coApplicantsName'>Name of Co-Applicant :</label></th>
            <th colSpan="14"><input type='text' name='coApplicantsName' id='coApplicantsName' value={coApplicantsName} onChange={handleChange} /></th>
          </tr>
             
          <tr>
            <th colSpan={4}><label htmlFor='personMetAtSiteName'>Contact Persons/ Nos :</label></th>
            <th colSpan="14"><input type='text' name='personMetAtSiteName' id='personMetAtSiteName' value={personMetAtSiteName} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='currentOwnerSellerName'>Name of Property Owner:</label></th>
            <th colSpan="14"><input type='text' name='currentOwnerSellerName' id='currentOwnerSellerName' value={currentOwnerSellerName} onChange={handleChange} /></th>
          </tr>
           </table>
           <table className={styles.reportTable} style={{marginBottom:"10px"}}>
          
          <tr><th colSpan={3}><name>Direction :</name></th>
            <th colSpan={3}><name>East</name></th>
            <th colSpan={3} ><name>West</name></th><th colSpan={3}><name>North</name></th>
            <th colSpan={3}><name>South</name></th>
            <th colSpan={3} ><name>Total in sft</name></th></tr>

          <tr><th colSpan={3}><name>Property Dimensions (As per Document)</name></th>
            <td colSpan={3}><input type="text" name='LegalAreaEast' value={LegalAreaEast} placeholder='' className={styles.input} onChange={handleChange} /></td>
            <td colSpan={3}><input type="text" name='LegalAreaWest' value={LegalAreaWest} placeholder='' className={styles.input} onChange={handleChange} /></td>
            <td colSpan={3}><input type="text" name='LegalAreaNorth' value={LegalAreaNorth} placeholder='' className={styles.input} onChange={handleChange} /></td>
            <td colSpan={3}><input type="text" name='LegalAreaSouth' value={LegalAreaSouth} placeholder='' className={styles.input} onChange={handleChange} /></td>
            <td colSpan={3}><input type="text" name='LegalTotalArea' value={LegalTotalArea} placeholder='' className={styles.input} onChange={handleChange} /></td></tr>

          <tr><th colSpan={3}><name>Property Dimensions (As per Actual)</name></th>
            <td colSpan={3}><input type="text" name='ActualAreaEast' value={ActualAreaEast} placeholder='' className={styles.input} onChange={handleChange} /></td>
            <td colSpan={3}><input type="text" name='ActualAreaWest' value={ActualAreaWest} placeholder='' className={styles.input} onChange={handleChange} /></td>
            <td colSpan={3}> <input type="text" name='ActualAreaNorth' value={ActualAreaNorth} placeholder='' className={styles.input} onChange={handleChange} /></td>
            <td colSpan={3}><input type="text" name='ActualAreaSouth' value={ActualAreaSouth} placeholder='' className={styles.input} onChange={handleChange} /></td>
            <td colSpan={3}><input type="text" name='ActualTotalArea' value={ActualTotalArea} placeholder='' className={styles.input} onChange={handleChange} /></td></tr>

          <tr>
            <th colSpan={4}><label htmlFor="statusHolding">Property Holding Type:</label></th>
            <th colSpan="14"><input list="StatusHoldingList" name='statusHolding' id='statusHolding' value={statusHolding} onChange={handleChange} />
              <datalist id="StatusHoldingList"><option value="Free Hold" /><option value="Lease Holding" /></datalist></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor="PropertyUsage">Property Usage :</label></th>
            <th colSpan="14"><input list="PropertyUsageList" name='PropertyUsage' id='PropertyUsage' value={PropertyUsage} onChange={handleChange} />
              <datalist id="PropertyUsageList">
                <option value="Residential" /><option value="Shop" /><option value="Gowdown" /><option value="Office" />
                <option value="Industrial" /><option value="Plot" /><option value="Commercial" />
              </datalist></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='OtherDocuments'>Area Authorized as per TCP</label></th>
            <th colSpan="14"><input type='text' name='OtherDocuments' id='OtherDocuments' value={OtherDocuments} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='addressAsPerLegalDocuments'>Address as per Legal documenst :</label></th>
            <th colSpan="14"><input type='text' name='addressAsPerLegalDocuments' id='addressAsPerLegalDocuments' value={addressAsPerLegalDocuments} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='iflAddressAsPerActualSite'>Address as per actual at site :</label></th>
            <th colSpan="14"><input type='text' name='iflAddressAsPerActualSite' id='iflAddressAsPerActualSite' value={iflAddressAsPerActualSite} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='iflPersonMetAtSiteName'>Person Met/ Nos. :</label></th>
            <th colSpan="14"><input type='text' name='iflPersonMetAtSiteName' id='iflPersonMetAtSiteName' value={iflPersonMetAtSiteName} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='NearestLandmark'>Nearest Landmark :</label></th>
            <th colSpan="14"><input type='text' name='NearestLandmark' id='NearestLandmark' value={NearestLandmark} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='LocalityZoningType'>Zone as per City :</label></th>
            <th colSpan="14"><input list="LocalityZoningTypeList" name='Locality/zoning typeasperLatestDevelopmentMasterPlan' id='LocalityZoningType' value={formData['Locality/zoning typeasperLatestDevelopmentMasterPlan'] ?? formData.LocalityzoningtypeasperLatestDevelopmentMasterPlan ?? ''} onChange={handleChange} />
              <datalist id="LocalityZoningTypeList">
                <option value="Residential" /><option value="Industrial" /><option value="Commercial" /><option value="Agriculture" />
              </datalist></th>
          </tr>
          <tr>
            <th colSpan={4}><name>Site Boundaries</name></th>
            <th colSpan={4}><name>Site Boundaries (As per Documents)</name></th>
            <th colSpan={5}><name>Site Boundaries (Actual as verified at time of site visit)</name></th>
            <th colSpan='5'><name>Site Boundaries (As per Endrosement)</name></th>
          </tr>
          <tr>
            <th colSpan={4}><name>North :</name></th>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={4}><name>East :</name></th>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={4}><name>West :</name></th>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={4}><name>South :</name></th>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
            <td  colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>

          <tr>
            <th colSpan={4}><label htmlFor="TypeOfRoad">Approach Road Type:</label></th>
            <th colSpan="5"><input list="TypeOfRoadList" name='TypeOfRoad' id='TypeOfRoad' value={TypeOfRoad} onChange={handleChange} />
              <datalist id="TypeOfRoadList"><option value="Concrete" /><option value="Tar" /><option value="WBM" /><option value="Pandhan Road" /></datalist></th>
            <th colSpan={4}><label htmlFor="WidthOfRoad">Width of Road :(Fit)</label></th>
            <th colSpan="5"><input list="WidthOfRoadList" name='WidthOfRoad' id='WidthOfRoad' value={WidthOfRoad} onChange={handleChange} />
              <datalist id="WidthOfRoadList"><option value="5 feet" /><option value="10 Feet" /><option value="15 fett" /><option value="20 feet" /></datalist><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor="ClassOfLocality">Neighborhood Type :</label></th>
            <th colSpan="5"><input list="ClassOfLocalityList" name='ClassOfLocality' id='ClassOfLocality' value={ClassOfLocality} onChange={handleChange} />
              <datalist id="ClassOfLocalityList"><option value="High-end Class" /><option value="Upper-Mid-end Class" /><option value="Mid-end Class" /><option value="Lower Class" /></datalist><br /></th>

            <th colSpan={4}><label htmlFor="InfrastructureInArea">Marketability :</label></th>
            <th colSpan="5"><input list="InfrastructureList" name='InfrastructureInArea' id='InfrastructureInArea' value={InfrastructureInArea} onChange={handleChange} />
              <datalist id="InfrastructureList">
                <option value=" Poor" />
                <option value="Average" />
                <option value="Good" />
                <option value="Very Good" /></datalist></th>
          </tr>
          <tr>
            <th colSpan={2}><name>Accessibility</name></th>
            <th colSpan={4}><label htmlFor="connectivity">Connectivity</label></th>
            <th colSpan="4"><input list="ConnectivityList" name='connectivity' id='connectivity' value={connectivity} onChange={handleChange} />
              <datalist id="ConnectivityList"><option value="Available." />
                <option value="Not Available." /></datalist></th>

            <th colSpan={4}><label htmlFor='DistanceFromMainMarket'>Proximity to amenities : :</label></th>
            <th colSpan="4"><input type='text' name='DistanceFromMainMarket' id='DistanceFromMainMarket' value={DistanceFromMainMarket} onChange={handleChange} /></th>
          </tr>
           

          <tr>
            <th colSpan={4}><label htmlFor="siteAccess">Site Access</label></th>
            <th colSpan="5"><input list="SiteAccessList" name='siteAccess' id='siteAccess' value={siteAccess} onChange={handleChange} />
              <datalist id="SiteAccessList"><option value="Available." />
                <option value="Not Available." /></datalist></th>
            <th colSpan={4}><label htmlFor="isthepropertywithinmunicipalLimit"> Within Municipal Limits '</label></th>
            <th colSpan="5"><input list="MunicipalLimitList" name='isthepropertywithinmunicipalLimit' id='isthepropertywithinmunicipalLimit' value={formData.isthepropertywithinmunicipalLimit ?? ''} onChange={handleChange} />
              <datalist id="MunicipalLimitList"><option value="Yes" /><option value="No" /></datalist><br /></th>
          </tr>
          
          <tr>
            <th rowSpan={4} colSpan={2}><name>Property Identified
              through</name></th>
            <th colSpan={4}><label htmlFor='iflPropertyDemarcated'>Site/ Plot demarcation  :</label></th>
            <th colSpan="12"><input list="IflPropertyDemarcatedList" name='iflPropertyDemarcated' id='iflPropertyDemarcated' value={iflPropertyDemarcated} onChange={handleChange} />
              <datalist id="IflPropertyDemarcatedList"><option value="Yes" /><option value="No" /></datalist><br /></th></tr>
          <tr>
            <th colSpan={4}><label htmlFor='neighborInquiry'>  Neigbor's inquiry - Yes :</label></th>
            <th colSpan="12"><input list="NeighborInquiryList" name='neighborInquiry' id='neighborInquiry' value={neighborInquiry} onChange={handleChange} />
              <datalist id="NeighborInquiryList"><option value="Yes" /><option value="No" /></datalist><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='PropertyIdentifiedThrough'>Property Identified through :</label></th>
            <th colSpan="12"><input list='PropertyIdentifiedThroughList' name='PropertyIdentifiedThrough' id='PropertyIdentifiedThrough' value={PropertyIdentifiedThrough} onChange={handleChange} />
              <datalist id='PropertyIdentifiedThroughList'><option value='Person met at Site' /></datalist></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='eMeterMatching'>        E meter is matching :</label></th>
            <th colSpan="12"><input list="EMeterMatchingList" name='eMeterMatching' id='eMeterMatching' value={eMeterMatching} onChange={handleChange} />
              <datalist id="EMeterMatchingList"><option value="Yes" /><option value="No" /></datalist><br /></th>
          </tr>
         
          <tr>
            <th  colSpan={2}><name>Property Identified
              through</name></th>
            <th  colSpan={4}><label htmlFor='contactNoForPersonMet'>Surrounding Development / Habbitation (Percentage) :</label></th>
            <th colSpan="12"><input type='text' name='contactNoForPersonMet' id='contactNoForPersonMet' value={contactNoForPersonMet} onChange={handleChange} /></th>
          </tr>
          </table>
          <table className={styles.reportTable} style={{marginBottom:"10px"}}>

          <tr><th colSpan="18"><name>Document Details</name></th></tr>
          <tr>
            <th rowSpan={5} colSpan={3}><name>Municipal Details</name></th>
            <th colSpan={4}><label htmlFor='sanctionPlanProvided'>Sanction plan provided :</label></th>
            <th colSpan="4"><input type='text' name='sanctionPlanProvided' id='sanctionPlanProvided' value={sanctionPlanProvided} onChange={handleChange} /><br /></th>
            <th colSpan={3}><label htmlFor='sanctionPermitNo'>Sanction/ Permit No. – </label></th>
            <th colSpan="4"><input type='text' name='sanctionPermitNo' id='sanctionPermitNo' value={sanctionPermitNo} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='dateOfSanctionNoOfFloors'>Date of Sanction – Not furnished. No. of Floors sanctioned – </label></th>
            <th colSpan="4"><input type='text' name='dateOfSanctionNoOfFloors' id='dateOfSanctionNoOfFloors' value={dateOfSanctionNoOfFloors} onChange={handleChange} /><br /></th>

            <th colSpan={3}><label htmlFor='sanctionValidTill'>Valid Till - </label></th>
            <th colSpan="4"><input type='text' name='sanctionValidTill' id='sanctionValidTill' value={sanctionValidTill} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={5}><label htmlFor='sanctionedAreas'>Sanctioned Areas - </label></th>
            <th colSpan="10"><input type='text' name='sanctionedAreas' id='sanctionedAreas' value={sanctionedAreas} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={5}><label htmlFor='sanctioningAuthority'>Sanctioning Authority - </label></th>
            <th colSpan="10"><input type='text' name='sanctioningAuthority' id='sanctioningAuthority' value={sanctioningAuthority} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={5}><label htmlFor='municipalDaCompliance'>Municipal / DA Compliance (Compliance to maximum permissible area)  - </label></th>
            <th colSpan="10"><input type='text' name='municipalDaCompliance' id='municipalDaCompliance' value={municipalDaCompliance} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='CommencementCertificate'>Commencement Certificate :</label></th>
            <th colSpan="14"><input type='text' name='CommencementCertificate' id='CommencementCertificate' value={CommencementCertificate} onChange={handleChange} /></th>
          </tr>
          <tr><th colSpan={4}><label htmlFor='documentsProvided'>Documents as Provided :</label></th>
            <th colSpan="14"><input type='text' name='documentsProvided' id='documentsProvided' value={documentsProvided} onChange={handleChange} /><br /></th></tr>

          <tr><th colSpan="18"><name>TECHNICAL DETAILS:</name></th></tr>
          <tr>
            <th colSpan={3}><label htmlFor='typeOfProperty'>Type of Property :</label></th>
            <th colSpan="3"><input list="TypeofPropertyList" name='typeOfProperty' id='typeOfProperty' value={typeOfProperty} onChange={handleChange} />
              <datalist id='TypeofPropertyList'>
                <option value="Flat" /><option value="Bungalow" /><option value="Row House" /><option value="Duplex" />
                <option value="Shop" /><option value="Godown" /><option value="Office" /><option value="Industrial" />
                <option value="Plot" /><option value="Under-Construction" />
              </datalist></th>

            <th colSpan={3}><label htmlFor="NoOfFloors">No. Of Stories :</label></th>
            <th colSpan="3"><input list='NoOfFloorsList' name='NoOfFloors' id='NoOfFloors' value={NoOfFloors} onChange={handleChange} />
              <datalist id="NoOfFloorsList"><option value="Ground + one" /><option value="Ground + two" /><option value="Ground + Three" /></datalist></th>
            <th colSpan={3}><label htmlFor='tenantOccupied'>Tenant Occupied:</label></th>
            <th colSpan="3"><input list="TenantOccupiedList" name='tenantOccupied' id='tenantOccupied' value={tenantOccupied} onChange={handleChange} />
              <datalist id="TenantOccupiedList"><option value='Yes' /><option value='No' /></datalist></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='noOfTenantsDetails'>No. of Tenants / Details  :</label></th>
            <th colSpan="14"><input type='text' name='noOfTenantsDetails' id='noOfTenantsDetails' value={noOfTenantsDetails} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor="TypeOfStructure">Construction Type :</label></th>
            <th colSpan="14"><input list="TypeOfStructureList" name='TypeOfStructure' id='TypeOfStructure' value={TypeOfStructure} onChange={handleChange} />
              <datalist id="TypeOfStructureList"><option value="RCC" /><option value="Load Bearing" /><option value="Steel Structure with bricks wall And AC Sheet roofing" /></datalist><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='noOfLifts'>No. of lifts  :</label></th>
            <th colSpan="14"><input type='text' name='noOfLifts' id='noOfLifts' value={noOfLifts} onChange={handleChange} /></th>
          </tr>


          <tr><th rowSpan={3} colSpan={3}><name>Accommodation Details to be mentioned</name></th></tr>

          <tr>
            <th colSpan={3}><label htmlFor='basementFloor'>Basement Floor   :</label></th>
            <th colSpan="4"><input type='text' name='basementFloor' id='basementFloor' value={basementFloor} onChange={handleChange} /></th>
            <th colSpan={4}><label htmlFor='mezzanineFloor'>Mezzanine Floor  :</label></th>
            <th colSpan="4"><input type='text' name='mezzanineFloor' id='mezzanineFloor' value={mezzanineFloor} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='groundFloor'>Ground Floor :</label></th>
            <th colSpan="4"><input type='text' name='groundFloor' id='groundFloor' value={groundFloor} onChange={handleChange} /></th>
            <th colSpan={4}><label htmlFor='firstFloor'>First Floor :</label></th>
            <th colSpan="4"><input type='text' name='firstFloor' id='firstFloor' value={firstFloor} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='secondFloor'>Second Floor :</label></th>
            <th colSpan="5"><input type='text' name='secondFloor' id='secondFloor' value={secondFloor} onChange={handleChange} /></th>
            <th colSpan={4}><label htmlFor='upperFloors'>Any other Upper floors :</label></th>
            <th colSpan="5"><input type='text' name='upperFloors' id='upperFloors' value={upperFloors} onChange={handleChange} /></th>
          </tr>

          
          <tr>
            <th colSpan={4}><label htmlFor='floorNoForFlat'>Floor No in case of Flat:</label></th>
            <th colSpan="14"><input type='number' name='floorNoForFlat' id='floorNoForFlat' value={floorNoForFlat} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='accommodationOfFlat'>Accommodation of Flat:</label></th>
            <th colSpan="14"><input type='number' name='accommodationOfFlat' id='accommodationOfFlat' value={accommodationOfFlat} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='accommodationOfFlatExtra'>Is the property has an independent unit & has an independent access :</label></th>
            <th colSpan="14"><input type='number' name='accommodationOfFlatExtra' id='accommodationOfFlatExtra' value={accommodationOfFlatExtra} onChange={handleChange} /><br /></th>
          </tr>
               
          <tr><th rowSpan={3} colSpan={2}><name>Floor wise Occupancy (As per Client / Contact person meet at site)</name></th>
            <th colSpan={2}><label htmlFor='floorwiseContactPerson'>Contact person meet at site  :</label></th>
            <th colSpan="4"><input type='text' name='floorwiseContactPerson' id='floorwiseContactPerson' value={floorwiseContactPerson} onChange={handleChange} /><br /></th>
            <th rowSpan={2} colSpan={2}><name>Building Finishes</name></th>

            <th colSpan={4}><label htmlFor="ExternalFinishing">Exterior :</label></th>
            <th colSpan="4"><input list="ExternalFinishingList" name='ExternalFinishing' id='ExternalFinishing' value={ExternalFinishing} onChange={handleChange} />
              <datalist id="ExternalFinishingList"><option value="Average" /><option value="Fair" /><option value="Good" /><option value="Very Good" /><option value="Under-Construction" /></datalist></th>


          </tr>
          <tr>
            <th colSpan={2}><label htmlFor='OccupationStatus'>Occupant:</label></th>
            <th colSpan="4"><input list="OccupationStatusList" name='OccupationStatus' id='OccupationStatus' value={OccupationStatus} onChange={handleChange} />
              <datalist id='OccupationStatusList'>
                <option value='Self' />
                <option value='Ranted' />
                <option value='Vacant' />
                <option value='Under-Construction' />
              </datalist></th>
            
              <th colSpan={4}><label htmlFor="interiorFinishing">Interior :</label></th>
              <th colSpan="4"><input list="InteriorFinishingList" name='interiorFinishing' id='interiorFinishing' value={interiorFinishing} onChange={handleChange} />
                <datalist id="InteriorFinishingList"><option value="Average" /><option value="Fair" /><option value="Good" /><option value="Very Good" /><option value="Under-Construction" /></datalist></th>
            
          </tr>

          <tr>
            <th colSpan={6}><label htmlFor='Pincode'>Details of commercial usage if any – :</label></th>
            <th colSpan="10"><input type='text' name='Pincode' id='Pincode' value={Pincode} onChange={handleChange} /></th>
          </tr>
            </table>   
          <table className={styles.reportTable} style={{marginBottom:"10px"}}>
          <tr>
            <th colSpan={4}><label htmlFor="TypesOfFlooring">flooring :</label></th>
            <th colSpan="14"><input list="TypesOfFlooringList" name='TypesOfFlooring' id='TypesOfFlooring' value={TypesOfFlooring} onChange={handleChange} />
              <datalist id="TypesOfFlooringList"><option value="Vitrified" /><option value="Granite" /><option value="Marble" /><option value="Italian Marble Flooring" /><option value="Mosaic tile" /><option value="Kota" /></datalist><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor="RoofConstruction">Roof Construction :</label></th>
            <th colSpan="14"><input list="RoofConstructionList" name='RoofConstruction' id='RoofConstruction' value={RoofConstruction} onChange={handleChange} />
              <datalist id="RoofConstructionList"><option value="RCC" /><option value="Load Bearing" /><option value="Under-Construction" /></datalist></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor="doorWindowFittings">Door / Window Nil. Fittings  :</label></th>
            <th colSpan="14"><input list="DoorWindowFittingsList" name='doorWindowFittings' id='doorWindowFittings' value={doorWindowFittings} onChange={handleChange} />
              <datalist id="DoorWindowFittingsList">
                <option value="Complete" />
                <option value="Not Complete" /></datalist></th>
          </tr>

          <tr><th colSpan={4}><label htmlFor='PercentageCompletion'>Completion Status :</label></th>
            <th colSpan="14"><input type='text' name='PercentageCompletion' id='PercentageCompletion' value={PercentageCompletion} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='RecommendedConstructionValue'>Completed  :</label></th>
            <th colSpan="14"><input type='text' name='RecommendedConstructionValue' id='RecommendedConstructionValue' value={RecommendedConstructionValue} onChange={handleChange} /><br /></th>
          </tr>

          <tr><th colSpan={4}><label htmlFor='PresentAge'>Current Age of Property :</label></th>
            <th colSpan="5"><input type='number' name='PresentAge' id='PresentAge' value={PresentAge} onChange={handleChange} /></th>
            <th colSpan={4}><label htmlFor='FuturePhysicalLife'>Residual Age:</label></th>
            <th colSpan="5"><input type='number' name='FuturePhysicalLife' id='FuturePhysicalLife' value={FuturePhysicalLife} onChange={handleChange} /><br /></th></tr>

          <tr>
            <th colSpan="18"><name>NDMA NORMS MET</name></th></tr>

          <tr><th colSpan={4}><label htmlFor="PropertyFallsUnderSeismicZone">Property falls under Seismic Zone :</label></th>
            <th colSpan="14"><input list="SeismicZoneList" name='PropertyFallsUnderSeismicZone' id='PropertyFallsUnderSeismicZone' value={PropertyFallsUnderSeismicZone} onChange={handleChange} />
              <datalist id="SeismicZoneList">
                <option value="Zone I" />
                <option value="Zone II" />
                <option value="Zone III" />
                <option value="Zone IV" />
                <option value="Zone V" />
              </datalist></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor="floodProneArea">Flood prone Area :</label></th>
            <th colSpan="14"><input list="FloodProneAreaList" name='floodProneArea' id='floodProneArea' value={floodProneArea} onChange={handleChange} />
              <datalist id="FloodProneAreaList">
                <option value="Yes" />
                <option value="No" /></datalist></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='environmentExposure'>What is the environment exposure  :</label></th>
            <th colSpan="14"><input list="EnvironmentExposureList" name='environmentExposure' id='environmentExposure' value={environmentExposure} onChange={handleChange} />
              <datalist id="EnvironmentExposureList">
                <option value='Low' />
                <option value='Moderate' />
                <option value='High' />
              </datalist></th>
          </tr>
          

          <tr>
            <th colSpan={4}><label htmlFor='CityTownVillage'>Which Cyclone Area is the building located in :</label></th>
            <th colSpan="14"><input type='text' name='CityTownVillage' id='CityTownVillage' value={CityTownVillage} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor="isLandslideZone">Is in any Landslide Zone the building located in?</label></th>
            <th colSpan="14"><input list="LandslideZoneList" name='isLandslideZone' id='isLandslideZone' value={isLandslideZone} onChange={handleChange} />
              <datalist id="LandslideZoneList">
                <option value="Yes" />
                <option value="No" /></datalist></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='personContactedAtSite'>Name of the person contacted at site (if any)</label></th>
            <th colSpan="14"><input type='text' name='personContactedAtSite' id='personContactedAtSite' value={formData.personContactedAtSite ?? ''} onChange={handleChange} /><br /></th>
          </tr>
            
          <tr>
            <th colSpan={4}><label htmlFor='PropertyFallsUnderCycloneZone'>Grant property / Sanad</label></th>
            <th colSpan="5"><input list='CycloneZoneList' name='PropertyFallsUnderCycloneZone' id='PropertyFallsUnderCycloneZone' value={PropertyFallsUnderCycloneZone} onChange={handleChange} />
              <datalist id="CycloneZoneList">
                <option value="Yes" />
                <option value="No" /></datalist></th>

            <th colSpan={4}><label htmlFor='DistanceFromBusStop'>Remarks :</label></th>
            <th colSpan="5"><input type='text' name='DistanceFromBusStop' id='DistanceFromBusStop' value={DistanceFromBusStop} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor="AnyRiskOfDemolition">Demolition Risk:</label></th>
            <th colSpan="5"><input list="DemolitionRiskList" name='AnyRiskOfDemolition' id='AnyRiskOfDemolition' value={AnyRiskOfDemolition} onChange={handleChange} />
              <datalist id="DemolitionRiskList"><option value="Yes" />
                <option value="No" />
              </datalist><br /></th>

            <th colSpan={4}><label htmlFor="isCoveredUnderPMAY">Is property covered under PMAY.</label></th>
            <th colSpan="5"><input list="PMAYList" name='isCoveredUnderPMAY' id='isCoveredUnderPMAY' value={isCoveredUnderPMAY} onChange={handleChange} />
              <datalist id="PMAYList"><option value="Not Available" />
                <option value="Available" />
              </datalist><br /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor="isNearWaterBody">Water body </label></th>
            <th colSpan="14"><input list="WaterBodyList" name='isNearWaterBody' id='isNearWaterBody' value={isNearWaterBody} onChange={handleChange} />
              <datalist id="WaterBodyList"><option value="Yes" />
                <option value="No" />
              </datalist><br /></th>
          </tr>
          <tr>
            <th colSpan={13}><label htmlFor="basicAmenitiesAvailable">Whether basic amenities like water, electricity, road, sewerage, telephone are available ? </label></th>
            <th colSpan="5"><input list="BasicAmenitiesList" name='basicAmenitiesAvailable' id='basicAmenitiesAvailable' value={basicAmenitiesAvailable} onChange={handleChange} />
              <datalist id="BasicAmenitiesList"><option value="Yes" />
                <option value="No" />
              </datalist><br /></th>
          </tr>
          
          <tr>
            <th colSpan={4}><label htmlFor='iflDateOfSiteVisit'>Date of Site Visit :</label></th>
            <th colSpan="14"><input type='text' name='iflDateOfSiteVisit' id='iflDateOfSiteVisit' value={iflDateOfSiteVisit} onChange={handleChange} /></th>
          </tr>
        
          <tr>

            <th colSpan="4"><name>Land Area</name></th>
            <th colSpan="4"><name>Total Area in Sft</name></th>
            <th colSpan="5"><name>Government Guideline Value / DLC Rate Sft</name></th>
            <th colSpan="5"><name>Value of Property in Rs.</name></th>
          </tr>
          <tr>
            <th colSpan="4"><name>Land </name></th>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
         
          <tr>
            <th colSpan="4"><name>Construction Component GF RCC</name></th>
            <td colSpan={4}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='totalValueOfProperty'>Total Value of the Property</label></th>
            <th colSpan="14"><input type='text' name='totalValueOfProperty' id='totalValueOfProperty' value={totalValueOfProperty} onChange={handleChange} /></th>
          </tr>
          </table>
          <table className={styles.reportTable} style={{marginBottom:"10px"}}>
          <tr>
            <th colSpan="18"><name>Valuation of the Property </name></th>
          </tr>
          <tr>
            <th colSpan="4"><name>Items</name></th>
            <th colSpan="4"><name>Permissible Area (In sq. Ft.)</name></th>
            <th colSpan="5"><name>Rate (Per Sq. Ft.)</name></th>
            <th colSpan="5"><name>Total Value ( ₹)</name></th>
          </tr>
          <tr>
            <th colSpan="4"><name>Land Component</name></th>
             <td colSpan="4"><input type='text' name='RecommendedRate' id='RecommendedRate' value={RecommendedRate} onChange={handleChange} /></td>
            <th colSpan="5"><input type='text' name='LandPlotArea' id='LandPlotArea' value={LandPlotArea} onChange={handleChange} /></th>
            <th colSpan="5"><input type='text' name='TotalLandValue' id='TotalLandValue' value={TotalLandValue} readOnly className={styles.readOnlyInput} /></th>
          </tr>
          <tr>
            <th colSpan="4"><name>Construction Component</name></th>
           <th colSpan="4"><input type='text' name='AdoptableBuiltUpArea' id='AdoptableBuiltUpArea' value={AdoptableBuiltUpArea} onChange={handleChange} /><br /></th>

           <th colSpan="5"><input type='text' name='ConstructionCost' id='ConstructionCost' value={ConstructionCost} onChange={handleChange} /><br /></th>
            <td colSpan={5}><input type='text' name='Totalvalue' id='Totalvalue' value={Totalvalue} readOnly className={styles.readOnlyInput} /></td>
          </tr>
          <tr>
            <th colSpan={10}><label htmlFor='stageOfConstruction'>Stage of construction :</label></th>
            <th colSpan="8"><input type='text' name='stageOfConstruction' id='stageOfConstruction' value={stageOfConstruction} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={10}><label htmlFor='amenitiesUnderConstruction'>Amenties :</label></th>
            <th colSpan="8"><input type='text' name='amenitiesUnderConstruction' id='amenitiesUnderConstruction' value={amenitiesUnderConstruction} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={10}><label htmlFor='TotalConstructionValue'>Total Value of the Property as on Date:</label></th>
            <th colSpan="8"><input type='text' name='TotalConstructionValue' id='TotalConstructionValue' value={TotalConstructionValue} onChange={handleChange} /><br /></th>
          </tr>
           
          <tr>
            <th colSpan={10}><label htmlFor='valueAfterCompletion'>If Under Construction - Value of the property after completion :</label></th>
            <th colSpan="8"><input type='text' name='valueAfterCompletion' id='valueAfterCompletion' value={valueAfterCompletion} readOnly className={styles.readOnlyInput} /></th>
          </tr>
           
          <tr>
            <th colSpan={4}><label htmlFor='TotalForcedDistressedValuecomplete'>DISTRESSED / FORCED VALUE :</label></th>
            <th colSpan="14"><input type='text' name='TotalForcedDistressedValuecomplete' id='TotalForcedDistressedValuecomplete' value={TotalForcedDistressedValuecomplete} readOnly className={styles.readOnlyInput} /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='valuationDoneEarlier'>Valuation Done Earlier with date of Valuation :</label></th>
            <th colSpan="14"><input type='text' name='valuationDoneEarlier' id='valuationDoneEarlier' value={valuationDoneEarlier} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='negativityInDetail'>Negativity in detail :- </label></th>
            <th colSpan="14"><input type='text' name='negativityInDetail' id='negativityInDetail' value={negativityInDetail} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='litigationObserved'>Any litigation observed on the property :</label></th>
            <th colSpan="14"><input type='text' name='litigationObserved' id='litigationObserved' value={litigationObserved} onChange={handleChange} /></th>
          </tr>
          

          <tr><th colSpan="18"><name>Remarks/Observation :</name></th></tr>
          {[1, 2, 3, 4, 5].map(n => (
            <tr key={n}>
              <th colSpan={2}><label htmlFor={`Remark${n}`}>Remark {n} :</label></th>
              <th colSpan={16}>
                <input type="text" id={`Remark${n}`} name={`remark${n}`} list={`Remark${n}List`} value={formData[`remark${n}`] || ''} onChange={handleChange} />
                <datalist id={`Remark${n}List`}>
                  <option value="" />
                  <option value="Address - " />
                  <option value="Area " />
                  <option value="Report released on the basis of Sale Deed Draft, Sanction Plan,index II, Commencement Certificate,Approvedn Drawing plan" />
                  <option value="Unit number,Name plate and society board is not displayed on site. Property is identified  through Person met at the site" />
                </datalist>
                <br />
              </th>
            </tr>
          ))}
          <tr><td colSpan={2}><name>Undertaking :</name></td>
            <td colSpan="16"><p>
              1.The property has been assessed for tax by the respective authorities. <br></br>
              2.The construction of the property is within  the current FSI Norms and valuation has been considered as per the latest FSI norms permissible in the area.<br></br>
              3. The building has been constructed within boundaries of the identified plot and no encroachment of neighbouring property.<br></br>
              4. The property was inspected on  <td><input type="text" placeholder='' className={styles.input} /></td>
            </p><br /></td></tr>
            </table>
             <table className={styles.reportTable} style={{marginTop:"10px"}}>

      

          <tr><td colSpan="18">
            <name>{formData.Uploadphotosatelitemap_label || 'Satellite Map'}:</name>
            {formData.Uploadphotosatelitemap ? (
              <div>
                <img src={formData.Uploadphotosatelitemap} alt={formData.Uploadphotosatelitemap_label || 'Satellite Map'} className={styles.photoImg} />
                <button type="button" onClick={() => handleDeletePhoto('Uploadphotosatelitemap')} className={styles.deletePhotoButton}>Delete Photo</button>
              </div>
            ) : (<><label htmlFor='Uploadphotosatelitemap'>Upload photo satelite map:</label><input type='file' name='Uploadphotosatelitemap' id='Uploadphotosatelitemap' onChange={handleFileChange} /></>)}
            <br />
          </td></tr>
          </table>

           <table className={styles.reportTable} style={{marginTop:"10px"}}>

          <tr><td colSpan="18"><name>PHOTOGRAPHS OF PROPERTY:</name></td></tr>

          {[
            ['UploadphotoHall', 'Hall'], ['UploadphotoKichen', 'Kitchen'],
            ['UploadphotoBedroom', 'Bedroom'], ['UploadphotoOtherRoom', 'Other Room']
          ].reduce((rows, item, idx) => {
            if (idx % 2 === 0) rows.push([]);
            rows[rows.length - 1].push(item);
            return rows;
          }, []).map((pair, ri) => (
            <tr key={ri}>
              {pair.map(([key, label]) => (
                <td colSpan="9" key={key}>
                  <name>{formData[`${key}_label`] || label}:</name>
                  {formData[key] ? (
                    <div>
                      <img src={formData[key]} alt={formData[`${key}_label`] || label} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5' }} className={styles.photoImg} />
                      <button type="button" onClick={() => handleDeletePhoto(key)} className={styles.deletePhotoButton}>Delete Photo</button>
                    </div>
                  ) : (<><label htmlFor={key}>Upload photo {label}:</label><input type='file' name={key} id={key} onChange={handleFileChange} /></>)}
                </td>
              ))}
            </tr>
          ))}
          </table>

          <table className={styles.reportTable} style={{marginTop:"10px"}}>

          {[
            ['UploadphotoOtherPhoto', 'Other Photo'], ['UploadphotoExternalPhoto', 'External Photo'],
            ['UploadphotoFrontSite', 'Front Site'], ['UploadphotoRoadSite', 'Road Site']
          ].reduce((rows, item, idx) => {
            if (idx % 2 === 0) rows.push([]);
            rows[rows.length - 1].push(item);
            return rows;
          }, []).map((pair, ri) => (
            <tr key={ri}>
              {pair.map(([key, label]) => (
                <th colSpan="9" key={key}>
                  <name>{formData[`${key}_label`] || label}:</name>
                  {formData[key] ? (
                    <div>
                      <img src={formData[key]} alt={formData[`${key}_label`] || label} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5' }} className={styles.photoImg} />
                      <button type="button" onClick={() => handleDeletePhoto(key)} className={styles.deletePhotoButton}>Delete Photo</button>
                    </div>
                  ) : (<><label htmlFor={key}>Upload photo {label}:</label><input type='file' name={key} id={key} onChange={handleFileChange} /></>)}
                </th>
              ))}
            </tr>
          ))}
          </table>

        <table className={styles.reportTable} style={{marginTop:"10px"}}>

          <tr>
            <th colSpan="9">
              <name>{formData.UploadphotoSelfieWithProperty_label || 'Selfie with Property'}:</name>
              {formData.UploadphotoSelfieWithProperty ? (
                <div>
                  <img src={formData.UploadphotoSelfieWithProperty} alt={formData.UploadphotoSelfieWithProperty_label || 'Selfie with Property'} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5' }} className={styles.photoImg} />
                  <button type="button" onClick={() => handleDeletePhoto('UploadphotoSelfieWithProperty')} className={styles.deletePhotoButton}>Delete Photo</button>
                </div>
              ) : (<><label htmlFor='UploadphotoSelfieWithProperty'>Upload photo selfie with property:</label><input type='file' name='UploadphotoSelfieWithProperty' id='UploadphotoSelfieWithProperty' onChange={handleFileChange} /></>)}
            </th>
            <th colSpan="9">
              <name>{formData.UploadphotoSelfieWithPerson_label || 'Selfie with Person'}:</name>
              {formData.UploadphotoSelfieWithPerson ? (
                <div>
                  <img src={formData.UploadphotoSelfieWithPerson} alt={formData.UploadphotoSelfieWithPerson_label || 'Selfie with Person'} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5' }} className={styles.photoImg} />
                  <button type="button" onClick={() => handleDeletePhoto('UploadphotoSelfieWithPerson')} className={styles.deletePhotoButton}>Delete Photo</button>
                </div>
              ) : (<><label htmlFor='UploadphotoSelfieWithPerson'>Upload photo selfie with person met at property:</label><input type='file' name='UploadphotoSelfieWithPerson' id='UploadphotoSelfieWithPerson' onChange={handleFileChange} /></>)}
            </th>
          </tr>

        </table>
      </div>
    </div>
  )
}
